<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b = body();
$story_id = $b['story_id'] ?? '';
if (!$story_id) err('story_id required');

$st = db()->prepare('SELECT s.*, m.owner_id FROM memorial_stories s JOIN memorials m ON m.id = s.memorial_id WHERE s.id = ?');
$st->execute([$story_id]);
$story = $st->fetch();
if (!$story) err('Story not found', 404);
if ($story['owner_id'] !== $user['id'] && $story['author_id'] !== $user['id']) err('Forbidden', 403);

db()->prepare('DELETE FROM memorial_stories WHERE id = ?')->execute([$story_id]);
ok(['success' => true]);
