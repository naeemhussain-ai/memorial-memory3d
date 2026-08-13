<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b    = body();
$id = $b['id'] ?? '';
if (!$id) err('Memorial ID required');
$st = db()->prepare('SELECT owner_id FROM memorials WHERE id = ?');
$st->execute([$id]);
$row = $st->fetch();
if (!$row) err('Memorial not found', 404);
if ($row['owner_id'] !== $user['id']) err('Forbidden', 403);
db()->prepare('DELETE FROM memorials WHERE id = ?')->execute([$id]);
ok(['deleted' => true]);
