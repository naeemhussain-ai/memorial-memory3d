<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$b = body();
$memorial_id = $b['memorial_id'] ?? '';
if (!$memorial_id) err('memorial_id required');

$ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$ip_hash = hash('sha256', $ip . 'view_salt_mp');

$check = db()->prepare('SELECT COUNT(*) FROM memorial_views WHERE memorial_id = ? AND ip_hash = ? AND viewed_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)');
$check->execute([$memorial_id, $ip_hash]);
if ((int)$check->fetchColumn() === 0) {
    db()->prepare('INSERT INTO memorial_views (id, memorial_id, ip_hash) VALUES (?, ?, ?)')->execute([uuid(), $memorial_id, $ip_hash]);
}

$count = db()->prepare('SELECT COUNT(*) FROM memorial_views WHERE memorial_id = ?');
$count->execute([$memorial_id]);
ok(['view_count' => (int)$count->fetchColumn()]);
