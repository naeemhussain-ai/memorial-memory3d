<?php
require_once __DIR__ . '/../config.php';
cors();
$q     = trim($_GET['q']     ?? '');
$limit = min((int)($_GET['limit'] ?? 12), 50);

if ($q) {
    $like = '%' . $q . '%';
    $st = db()->prepare('SELECT id, slug, name, birth_date, death_date, bio, profile_photo, cover_photo, created_at FROM memorials WHERE is_private = 0 AND (name LIKE ? OR bio LIKE ?) ORDER BY created_at DESC LIMIT ' . $limit);
    $st->execute([$like, $like]);
} else {
    $st = db()->prepare('SELECT id, slug, name, birth_date, death_date, bio, profile_photo, cover_photo, created_at FROM memorials WHERE is_private = 0 ORDER BY created_at DESC LIMIT ' . $limit);
    $st->execute([]);
}
ok($st->fetchAll());
