<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b    = body();
$memorial_id = $b['memorial_id'] ?? '';
$url         = $b['url']         ?? '';
if (!$memorial_id) err('memorial_id required');
if (!$url)         err('url required');
$st = db()->prepare('SELECT owner_id FROM memorials WHERE id = ?');
$st->execute([$memorial_id]);
$memorial = $st->fetch();
if (!$memorial) err('Memorial not found', 404);
if ($memorial['owner_id'] !== $user['id']) err('Forbidden', 403);
$id = uuid();
db()->prepare('INSERT INTO memorial_media (id, memorial_id, uploader_id, type, url, caption) VALUES (?, ?, ?, ?, ?, ?)')
   ->execute([$id, $memorial_id, $user['id'], 'video', $url, $b['caption'] ?? null]);
$st = db()->prepare('SELECT * FROM memorial_media WHERE id = ?');
$st->execute([$id]);
ok($st->fetch(), 201);
