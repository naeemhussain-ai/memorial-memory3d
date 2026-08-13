<?php
require_once __DIR__ . '/../config.php';
cors();
$user = auth();
$st = db()->prepare('SELECT * FROM memorials WHERE owner_id = ? ORDER BY created_at DESC');
$st->execute([$user['id']]);
ok($st->fetchAll());
