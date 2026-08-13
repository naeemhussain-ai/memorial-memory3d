<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
if (empty($_FILES['file'])) err('No file uploaded');
$file    = $_FILES['file'];
$ext     = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$allowed = ['jpg','jpeg','png','webp','gif'];
if (!in_array($ext, $allowed)) err('File type not allowed');
if ($file['size'] > 10 * 1024 * 1024) err('File too large (max 10MB)');
if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0755, true);
$filename = uuid() . '.' . $ext;
$dest     = UPLOAD_DIR . $filename;
if (!move_uploaded_file($file['tmp_name'], $dest)) err('Upload failed');
resize_image($dest);
ok(['url' => UPLOAD_URL . $filename]);
