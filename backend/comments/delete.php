<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b = body();
$comment_id = $b['comment_id'] ?? '';
if (!$comment_id) err('comment_id required');

$st = db()->prepare('SELECT c.*, m.owner_id FROM story_comments c JOIN memorial_stories s ON s.id = c.story_id JOIN memorials m ON m.id = s.memorial_id WHERE c.id = ?');
$st->execute([$comment_id]);
$comment = $st->fetch();
if (!$comment) err('Comment not found', 404);
if ($comment['author_id'] !== $user['id'] && $comment['owner_id'] !== $user['id']) err('Forbidden', 403);

db()->prepare('DELETE FROM story_comments WHERE id = ?')->execute([$comment_id]);
ok(['success' => true]);
