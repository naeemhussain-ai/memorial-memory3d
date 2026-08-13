<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$user = auth();
$b    = body();
if (empty($b['name'])) err('Name is required');
$id    = uuid();
$slug  = slugify($b['name']);
$token = random_token();
db()->prepare('INSERT INTO memorials (id, slug, owner_id, name, birth_date, death_date, bio, cover_photo, is_private, share_token) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
   ->execute([$id, $slug, $user['id'], trim($b['name']), $b['birth_date'] ?? null, $b['death_date'] ?? null, $b['bio'] ?? null, $b['cover_photo'] ?? null, isset($b['is_private']) ? (int)$b['is_private'] : 0, $token]);
$st = db()->prepare('SELECT * FROM memorials WHERE id = ?');
$st->execute([$id]);
ok($st->fetch(), 201);
