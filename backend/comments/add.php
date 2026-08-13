<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$b = body();
$story_id    = $b['story_id']    ?? '';
$author_name = trim($b['author_name'] ?? '');
$content     = trim($b['content']     ?? '');
if (!$story_id || !$author_name || !$content) err('story_id, author_name and content required');
if (strlen($content) > 1000) err('Comment too long (max 1000 chars)');

$ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$ip_hash = hash('sha256', $ip . 'comment_salt_mp');
$rl = db()->prepare('SELECT COUNT(*) FROM rate_limits WHERE action = ? AND ip_hash = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)');
$rl->execute(['add_comment', $ip_hash]);
if ((int)$rl->fetchColumn() >= 10) err('Too many comments. Please try again later.', 429);

$st = db()->prepare('SELECT id, memorial_id FROM memorial_stories WHERE id = ? AND is_approved = 1');
$st->execute([$story_id]);
$story = $st->fetch();
if (!$story) err('Story not found', 404);

$author_id = null;
$auth_header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (str_starts_with($auth_header, 'Bearer ')) {
    $payload = jwt_decode(substr($auth_header, 7));
    if ($payload) $author_id = $payload['id'];
}

$id = uuid();
db()->prepare('INSERT INTO story_comments (id, story_id, author_name, author_id, content) VALUES (?, ?, ?, ?, ?)')
    ->execute([$id, $story_id, $author_name, $author_id, $content]);
db()->prepare('INSERT INTO rate_limits (id, action, ip_hash) VALUES (?, ?, ?)')->execute([uuid(), 'add_comment', $ip_hash]);

$row = db()->prepare('SELECT * FROM story_comments WHERE id = ?');
$row->execute([$id]);
ok($row->fetch(), 201);
