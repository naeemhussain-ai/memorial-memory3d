<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b = body();
$display_name = trim($b['display_name'] ?? '');
if (!$display_name) err('display_name required');
if (strlen($display_name) > 100) err('Display name too long');

db()->prepare('UPDATE users SET display_name = ? WHERE id = ?')->execute([$display_name, $user['id']]);
$st = db()->prepare('SELECT id, email, display_name, created_at FROM users WHERE id = ?');
$st->execute([$user['id']]);
ok($st->fetch());
