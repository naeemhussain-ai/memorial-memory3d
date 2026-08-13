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
$fields = [];
$params = [];
foreach (['name','birth_date','death_date','bio','cover_photo','profile_photo','is_private'] as $f) {
    if (array_key_exists($f, $b)) {
        $fields[] = "$f = ?";
        $params[]  = $f === 'is_private' ? (int)$b[$f] : ($b[$f] ?? null);
    }
}
if (empty($fields)) err('Nothing to update');
$params[] = $id;
db()->prepare('UPDATE memorials SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
$st = db()->prepare('SELECT * FROM memorials WHERE id = ?');
$st->execute([$id]);
ok($st->fetch());
