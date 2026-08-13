<?php
require_once __DIR__ . '/../config.php';
cors();
$memorial_id = $_GET['memorial_id'] ?? '';
if (!$memorial_id) err('memorial_id required');

$user_id = null;
$auth_header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (str_starts_with($auth_header, 'Bearer ')) {
    $payload = jwt_decode(substr($auth_header, 7));
    if ($payload) $user_id = $payload['id'];
}

$fcount = db()->prepare('SELECT COUNT(*) FROM memorial_follows WHERE memorial_id = ?');
$fcount->execute([$memorial_id]);
$followers_count = (int)$fcount->fetchColumn();

$following = false;
if ($user_id) {
    $f = db()->prepare('SELECT id FROM memorial_follows WHERE user_id = ? AND memorial_id = ?');
    $f->execute([$user_id, $memorial_id]);
    $following = (bool)$f->fetch();
}

$views = db()->prepare('SELECT COUNT(*) FROM memorial_views WHERE memorial_id = ?');
$views->execute([$memorial_id]);

ok(['following' => $following, 'followers_count' => $followers_count, 'view_count' => (int)$views->fetchColumn()]);
