<?php
require_once __DIR__ . '/../config.php';
cors();
$memorial_id = $_GET['memorial_id'] ?? '';
if (!$memorial_id) err('memorial_id required');
$st = db()->prepare('SELECT * FROM memorial_media WHERE memorial_id = ? ORDER BY uploaded_at ASC');
$st->execute([$memorial_id]);
ok($st->fetchAll());
