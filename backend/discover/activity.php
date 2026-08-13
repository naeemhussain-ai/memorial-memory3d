<?php
require_once __DIR__ . '/../config.php';
cors();

$limit = min((int)($_GET['limit'] ?? 20), 50);

$items = [];

// Recent approved stories from public memorials
try {
    $stSt = db()->prepare("
        SELECT 'story' AS activity_type,
               s.id, s.memorial_id, s.author_name, s.relationship,
               s.content,
               s.created_at AS activity_date,
               m.name AS memorial_name, m.slug AS memorial_slug,
               m.profile_photo AS memorial_photo
        FROM memorial_stories s
        JOIN memorials m ON m.id = s.memorial_id
        WHERE m.is_private = 0 AND s.is_approved = 1
        ORDER BY s.created_at DESC
        LIMIT ?
    ");
    $stSt->execute([$limit]);
    $stories = $stSt->fetchAll();
    foreach ($stories as $s) {
        $s['photo_url']  = null;
        $s['media_url']  = null;
        $items[] = $s;
    }
} catch (Exception $e) {}

// Recent media (photos/videos) from public memorials
try {
    $mmSt = db()->prepare("
        SELECT mm.type AS activity_type,
               mm.id, mm.memorial_id,
               mm.caption AS content,
               mm.url AS media_url,
               mm.uploaded_at AS activity_date,
               m.name AS memorial_name, m.slug AS memorial_slug,
               m.profile_photo AS memorial_photo
        FROM memorial_media mm
        JOIN memorials m ON m.id = mm.memorial_id
        WHERE m.is_private = 0
        ORDER BY mm.uploaded_at DESC
        LIMIT ?
    ");
    $mmSt->execute([$limit]);
    $media = $mmSt->fetchAll();
    foreach ($media as $mm) {
        $mm['author_name'] = null;
        $mm['relationship'] = null;
        $mm['photo_url']   = null;
        $items[] = $mm;
    }
} catch (Exception $e) {}

// Sort by date DESC (PHP 7.3 compatible)
usort($items, function($a, $b) {
    return strcmp($b['activity_date'], $a['activity_date']);
});

ok(array_slice($items, 0, $limit));
