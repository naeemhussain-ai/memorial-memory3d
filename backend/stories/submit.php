<?php
require_once __DIR__ . '/../config.php';
cors();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);
$b = body();
$memorial_id  = $b['memorial_id']  ?? '';
$author_name  = trim($b['author_name']  ?? '');
$content      = trim($b['content']      ?? '');
$relationship = trim($b['relationship'] ?? '');
$photo_url    = trim($b['photo_url']    ?? '');
if (!$memorial_id) err('memorial_id required');
if (!$author_name) err('author_name required');
if (!$content)     err('content required');
$st = db()->prepare('SELECT id FROM memorials WHERE id = ?');
$st->execute([$memorial_id]);
if (!$st->fetch()) err('Memorial not found', 404);
$ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$ip_hash = hash('sha256', $ip . 'submit_salt_mp');
$count_st = db()->prepare('SELECT COUNT(*) FROM rate_limits WHERE action = ? AND ip_hash = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)');
$count_st->execute(['submit_story', $ip_hash]);
if ((int)$count_st->fetchColumn() >= 5) err('Too many tributes submitted. Please try again later.', 429);
db()->prepare('INSERT INTO rate_limits (id, action, ip_hash) VALUES (?, ?, ?)')->execute([uuid(), 'submit_story', $ip_hash]);
$submitter_id = null;
$auth_header  = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if (str_starts_with($auth_header, 'Bearer ')) {
    $payload = jwt_decode(substr($auth_header, 7));
    if ($payload) $submitter_id = $payload['id'];
}
$id = uuid();
db()->prepare('INSERT INTO memorial_stories (id, memorial_id, author_id, author_name, relationship, content, photo_url) VALUES (?, ?, ?, ?, ?, ?, ?)')
   ->execute([$id, $memorial_id, $submitter_id, $author_name, $relationship ?: null, $content, $photo_url ?: null]);
$st = db()->prepare('SELECT * FROM memorial_stories WHERE id = ?');
$st->execute([$id]);
$story_row = $st->fetch();

// Notify memorial owner and followers
$owner_st = db()->prepare('SELECT owner_id, name, slug FROM memorials WHERE id = ?');
$owner_st->execute([$memorial_id]);
$mem = $owner_st->fetch();
if ($mem && $mem['owner_id'] !== $submitter_id) {
    $notif_id = uuid();
    $msg  = "{$author_name} left a tribute on the memorial for {$mem['name']}";
    $link = "/memorial/{$mem['slug']}";
    db()->prepare('INSERT INTO notifications (id, user_id, type, message, link) VALUES (?, ?, ?, ?, ?)')
        ->execute([$notif_id, $mem['owner_id'], 'new_tribute', $msg, $link]);
}
$follows_st = db()->prepare('SELECT user_id FROM memorial_follows WHERE memorial_id = ?');
$follows_st->execute([$memorial_id]);
$followers = $follows_st->fetchAll();
foreach ($followers as $follower) {
    if ($follower['user_id'] === $submitter_id || $follower['user_id'] === ($mem['owner_id'] ?? null)) continue;
    $fn_id = uuid();
    $fmsg  = "New tribute added on {$mem['name']}'s memorial";
    db()->prepare('INSERT INTO notifications (id, user_id, type, message, link) VALUES (?, ?, ?, ?, ?)')
        ->execute([$fn_id, $follower['user_id'], 'new_tribute', $fmsg, "/memorial/{$mem['slug']}"]);
}

ok($story_row, 201);
