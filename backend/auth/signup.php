<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$b = body();
$email    = trim($b['email']    ?? '');
$password = trim($b['password'] ?? '');
if (!$email || !$password)                         err('Email and password required');
if (!filter_var($email, FILTER_VALIDATE_EMAIL))    err('Invalid email');
if (strlen($password) < 6)                         err('Password must be at least 6 characters');
$st = db()->prepare('SELECT id FROM users WHERE email = ?');
$st->execute([$email]);
if ($st->fetch()) err('Email already registered', 409);
$id   = uuid();
$hash = password_hash($password, PASSWORD_BCRYPT);
db()->prepare('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)')->execute([$id, $email, $hash]);
$token = jwt_encode(['id' => $id, 'email' => $email, 'exp' => time() + 86400 * 30]);
ok(['token' => $token, 'user' => ['id' => $id, 'email' => $email, 'display_name' => null]], 201);
