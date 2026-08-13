<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$b = body();
$email    = trim($b['email']    ?? '');
$password = trim($b['password'] ?? '');
if (!$email || !$password) err('Email and password required');
$st = db()->prepare('SELECT id, email, password_hash, display_name FROM users WHERE email = ?');
$st->execute([$email]);
$user = $st->fetch();
if (!$user || !password_verify($password, $user['password_hash'])) err('Invalid email or password', 401);
$token = jwt_encode(['id' => $user['id'], 'email' => $user['email'], 'exp' => time() + 86400 * 30]);
ok(['token' => $token, 'user' => ['id' => $user['id'], 'email' => $user['email'], 'display_name' => $user['display_name']]]);
