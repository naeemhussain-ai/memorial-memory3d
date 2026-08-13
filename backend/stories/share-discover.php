<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b = body();
$story_id = $b['story_id'] ?? '';
if (!$story_id) err('story_id required');

$st = db()->prepare(
    'SELECT s.id, s.memorial_id, m.owner_id, m.is_private
     FROM memorial_stories s
     JOIN memorials m ON m.id = s.memorial_id
     WHERE s.id = ?'
);
$st->execute([$story_id]);
$row = $st->fetch();
if (!$row)                              err('Story not found', 404);
if ($row['owner_id'] !== $user['id'])   err('Only the memorial owner can share to Discover', 403);
if ((int)$row['is_private'] === 1)      err('Memorial must be public to share to Discover', 403);

db()->prepare('UPDATE memorial_stories SET shared_to_discover = 1 WHERE id = ?')
    ->execute([$story_id]);

ok(['shared' => true]);
