<?php
require_once __DIR__ . '/../config.php';
cors();
$user = auth();
$st = db()->prepare('SELECT id, email, display_name, created_at FROM users WHERE id = ?');
$st->execute([$user['id']]);
$row = $st->fetch();
if (!$row) err('User not found', 404);
ok(['user' => $row]);
