<?php
require_once __DIR__ . '/../config.php';
cors();
$user = auth();
$st = db()->prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50');
$st->execute([$user['id']]);
$rows = $st->fetchAll();
$unread = array_filter($rows, fn($r) => !$r['is_read']);
ok(['notifications' => array_values($rows), 'unread_count' => count($unread)]);
