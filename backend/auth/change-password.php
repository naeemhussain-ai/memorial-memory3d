<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b = body();
$current  = $b['current_password'] ?? '';
$new_pass = $b['new_password']     ?? '';
if (!$current || !$new_pass) err('current_password and new_password required');
if (strlen($new_pass) < 6) err('New password must be at least 6 characters');

$st = db()->prepare('SELECT password_hash FROM users WHERE id = ?');
$st->execute([$user['id']]);
$row = $st->fetch();
if (!$row || !password_verify($current, $row['password_hash'])) err('Current password is incorrect', 401);

$hash = password_hash($new_pass, PASSWORD_DEFAULT);
db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([$hash, $user['id']]);
ok(['success' => true]);
