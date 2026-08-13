<?php
require_once __DIR__ . '/../config.php';
cors();
$memorial_id = $_GET['memorial_id'] ?? '';
if (!$memorial_id) err('memorial_id required');
$st = db()->prepare('SELECT * FROM memorial_dates WHERE memorial_id = ? ORDER BY date ASC');
$st->execute([$memorial_id]);
ok($st->fetchAll());
