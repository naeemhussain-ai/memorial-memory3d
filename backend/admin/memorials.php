<?php
require_once __DIR__ . '/../config.php';
cors();
admin_auth();
$page   = max(1, (int)($_GET['page'] ?? 1));
$limit  = 20;
$offset = ($page - 1) * $limit;
$total  = (int)db()->query('SELECT COUNT(*) FROM memorials')->fetchColumn();
$st = db()->prepare('SELECT m.*, u.email as owner_email FROM memorials m JOIN users u ON u.id = m.owner_id ORDER BY m.created_at DESC LIMIT ? OFFSET ?');
$st->execute([$limit, $offset]);
ok(['memorials' => $st->fetchAll(), 'total' => $total, 'page' => $page, 'pages' => (int)ceil($total / $limit)]);
