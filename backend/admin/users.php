<?php
require_once __DIR__ . '/../config.php';
cors();
admin_auth();
$page   = max(1, (int)($_GET['page'] ?? 1));
$limit  = 20;
$offset = ($page - 1) * $limit;
$total  = (int)db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
$st = db()->prepare('SELECT u.id, u.email, u.display_name, u.created_at, COUNT(m.id) as memorial_count FROM users u LEFT JOIN memorials m ON m.owner_id = u.id GROUP BY u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?');
$st->execute([$limit, $offset]);
ok(['users' => $st->fetchAll(), 'total' => $total, 'page' => $page, 'pages' => (int)ceil($total / $limit)]);
