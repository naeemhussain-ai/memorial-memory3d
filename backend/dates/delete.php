<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b    = body();
$id = $b['id'] ?? '';
if (!$id) err('Date ID required');
$st = db()->prepare('SELECT md.id, m.owner_id FROM memorial_dates md JOIN memorials m ON m.id = md.memorial_id WHERE md.id = ?');
$st->execute([$id]);
$row = $st->fetch();
if (!$row) err('Date not found', 404);
if ($row['owner_id'] !== $user['id']) err('Forbidden', 403);
db()->prepare('DELETE FROM memorial_dates WHERE id = ?')->execute([$id]);
ok(['deleted' => true]);
