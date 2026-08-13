<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b = body();
$memorial_id = $b['memorial_id'] ?? '';
if (!$memorial_id) err('memorial_id required');

$st = db()->prepare('SELECT id, owner_id FROM memorials WHERE id = ?');
$st->execute([$memorial_id]);
$memorial = $st->fetch();
if (!$memorial) err('Memorial not found', 404);
if ($memorial['owner_id'] === $user['id']) err('Cannot follow your own memorial');

$check = db()->prepare('SELECT id FROM memorial_follows WHERE user_id = ? AND memorial_id = ?');
$check->execute([$user['id'], $memorial_id]);
$existing = $check->fetch();

if ($existing) {
    db()->prepare('DELETE FROM memorial_follows WHERE id = ?')->execute([$existing['id']]);
    $following = false;
} else {
    db()->prepare('INSERT INTO memorial_follows (id, user_id, memorial_id) VALUES (?, ?, ?)')->execute([uuid(), $user['id'], $memorial_id]);
    $following = true;
}

$count = db()->prepare('SELECT COUNT(*) FROM memorial_follows WHERE memorial_id = ?');
$count->execute([$memorial_id]);
ok(['following' => $following, 'followers_count' => (int)$count->fetchColumn()]);
