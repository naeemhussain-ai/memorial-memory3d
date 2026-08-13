<?php
require_once __DIR__ . '/../config.php';
cors();
admin_auth();
$users     = db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
$memorials = db()->query('SELECT COUNT(*) FROM memorials')->fetchColumn();
$stories   = db()->query('SELECT COUNT(*) FROM memorial_stories')->fetchColumn();
$media     = db()->query('SELECT COUNT(*) FROM memorial_media')->fetchColumn();
$views     = db()->query('SELECT COUNT(*) FROM memorial_views')->fetchColumn();
ok(['users' => (int)$users, 'memorials' => (int)$memorials, 'stories' => (int)$stories, 'media' => (int)$media, 'total_views' => (int)$views]);
