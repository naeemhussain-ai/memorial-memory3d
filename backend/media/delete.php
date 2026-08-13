<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b    = body();
$id = $b['id'] ?? '';
if (!$id) err('Media ID required');
$st = db()->prepare('SELECT mm.id, mm.url, mm.type, mm.uploader_id, m.owner_id FROM memorial_media mm JOIN memorials m ON m.id = mm.memorial_id WHERE mm.id = ?');
$st->execute([$id]);
$row = $st->fetch();
if (!$row) err('Media not found', 404);
if ($row['owner_id'] !== $user['id'] && $row['uploader_id'] !== $user['id']) err('Forbidden', 403);
if ($row['type'] === 'photo') {
    $filename = basename(parse_url($row['url'], PHP_URL_PATH));
    $path     = UPLOAD_DIR . $filename;
    if (file_exists($path)) @unlink($path);
}
db()->prepare('DELETE FROM memorial_media WHERE id = ?')->execute([$id]);
ok(['deleted' => true]);
