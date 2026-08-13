<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$b = body();
$story_id = $b['story_id'] ?? '';
if (!$story_id) err('story_id required');

$st = db()->prepare('SELECT id FROM memorial_stories WHERE id = ?');
$st->execute([$story_id]);
if (!$st->fetch()) err('Story not found', 404);

$ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$ip_hash = hash('sha256', $ip . 'like_salt_mp');

$user_id = null;
$auth_header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (str_starts_with($auth_header, 'Bearer ')) {
    $payload = jwt_decode(substr($auth_header, 7));
    if ($payload) $user_id = $payload['id'];
}

// Logged-in users tracked by user_id; anonymous by ip_hash
$identifier = $user_id ? 'u:' . $user_id : $ip_hash;

$check = db()->prepare('SELECT id FROM story_likes WHERE story_id = ? AND ip_hash = ?');
$check->execute([$story_id, $identifier]);
$existing = $check->fetch();

if ($existing) {
    db()->prepare('DELETE FROM story_likes WHERE id = ?')->execute([$existing['id']]);
    $liked = false;
} else {
    db()->prepare('INSERT INTO story_likes (id, story_id, ip_hash, user_id) VALUES (?, ?, ?, ?)')
        ->execute([uuid(), $story_id, $identifier, $user_id]);
    $liked = true;
}

$count = db()->prepare('SELECT COUNT(*) FROM story_likes WHERE story_id = ?');
$count->execute([$story_id]);
ok(['liked' => $liked, 'like_count' => (int)$count->fetchColumn()]);
