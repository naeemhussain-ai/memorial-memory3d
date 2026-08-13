<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
admin_auth();
$b = body();
$memorial_id = $b['memorial_id'] ?? '';
if (!$memorial_id) err('memorial_id required');
$st = db()->prepare('SELECT id FROM memorials WHERE id = ?');
$st->execute([$memorial_id]);
if (!$st->fetch()) err('Memorial not found', 404);
db()->prepare('DELETE FROM memorials WHERE id = ?')->execute([$memorial_id]);
ok(['success' => true]);
