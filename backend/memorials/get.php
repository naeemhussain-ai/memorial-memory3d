<?php
require_once __DIR__ . '/../config.php';
cors();
$slug = $_GET['slug'] ?? '';
if (!$slug) err('Slug required');
$st = db()->prepare('SELECT * FROM memorials WHERE slug = ?');
$st->execute([$slug]);
$memorial = $st->fetch();
if (!$memorial) err('Memorial not found', 404);
ok($memorial);
