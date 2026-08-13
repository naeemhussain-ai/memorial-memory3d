<?php
require_once __DIR__ . '/../config.php';
cors();
$story_id = $_GET['story_id'] ?? '';
if (!$story_id) err('story_id required');
$st = db()->prepare('SELECT * FROM story_comments WHERE story_id = ? ORDER BY created_at ASC');
$st->execute([$story_id]);
ok($st->fetchAll());
