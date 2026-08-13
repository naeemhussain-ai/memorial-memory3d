<?php
require_once __DIR__ . '/../config.php';
cors();
$memorial_id = $_GET['memorial_id'] ?? '';
if (!$memorial_id) err('memorial_id required');

$user_id = null;
$auth_header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (str_starts_with($auth_header, 'Bearer ')) {
    $payload = jwt_decode(substr($auth_header, 7));
    if ($payload) $user_id = $payload['id'];
}
$mem = db()->prepare('SELECT owner_id FROM memorials WHERE id = ?');
$mem->execute([$memorial_id]);
$memorial = $mem->fetch();
if (!$memorial) err('Memorial not found', 404);

$is_owner = $user_id && $memorial['owner_id'] === $user_id;

// Fetch stories with like_count and comment_count
$sql = 'SELECT s.*,
        (SELECT COUNT(*) FROM story_likes WHERE story_id = s.id) AS like_count,
        (SELECT COUNT(*) FROM story_comments WHERE story_id = s.id) AS comment_count
        FROM memorial_stories s
        WHERE s.memorial_id = ?';
if (!$is_owner) $sql .= ' AND s.is_approved = 1';
$sql .= ' ORDER BY s.created_at DESC';

$st = db()->prepare($sql);
$st->execute([$memorial_id]);
$stories = $st->fetchAll();

// Determine which stories the current user has already liked
$liked_ids = [];
if ($user_id) {
    $identifier = 'u:' . $user_id;
    $lk = db()->prepare('SELECT story_id FROM story_likes WHERE ip_hash = ?');
    $lk->execute([$identifier]);
    $liked_ids = array_column($lk->fetchAll(), 'story_id');
}

foreach ($stories as &$story) {
    $story['liked_by_me'] = in_array($story['id'], $liked_ids) ? 1 : 0;
}

ok($stories);
