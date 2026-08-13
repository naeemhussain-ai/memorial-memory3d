<?php
require_once __DIR__ . '/../config.php';
cors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') err('Method not allowed', 405);

define('GHL_TOKEN',    'pit-0d20f8fc-2d84-4795-ba05-098a2f7b99e3');
define('GHL_LOCATION', 'I6ZFYN1013tvUPyAYOl6');
define('GHL_PIPELINE', 'ctqaZsPZyWZdeLdwuhmM');
define('GHL_STAGE',    'e3031757-d877-4193-9675-dbe23be37f22');
define('IMGBB_KEY',    'c2a86e967ccd49d1f3db956b58434dd0');
define('GHL_BASE',     'https://services.leadconnectorhq.com');

$b = body();

$name         = trim($b['name']         ?? '');
$email        = trim($b['email']        ?? '');
$phone        = trim($b['phone']        ?? '');
$orderDetails = trim($b['orderDetails'] ?? '');
$totalPrice   = trim($b['totalPrice']   ?? '');
$photoBase64  = trim($b['photoBase64']  ?? '');
$memorialName = trim($b['memorialName'] ?? '');
$memorialSlug = trim($b['memorialSlug'] ?? '');

if (!$name)         err('Name is required');
if (!$email)        err('Email is required');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) err('Invalid email address');
if (!$phone)        err('Phone is required');
if (!$orderDetails) err('Order details are required');

function ghl(string $method, string $path, array $data = []): array {
    $url = GHL_BASE . $path;
    $ch  = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_HTTPHEADER     => [
            'Authorization: Bearer ' . GHL_TOKEN,
            'Version: 2021-07-28',
            'Content-Type: application/json',
            'Accept: application/json',
        ],
    ]);
    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    } elseif ($method === 'PUT') {
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PUT');
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    }
    $res = curl_exec($ch);
    curl_close($ch);
    return json_decode($res ?: '{}', true) ?? [];
}

$photoUrl = '';
if ($photoBase64) {
    $imgData = preg_replace('/^data:[^;]+;base64,/', '', $photoBase64);
    $ch = curl_init('https://api.imgbb.com/1/upload?key=' . IMGBB_KEY);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 30,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => ['image' => $imgData],
    ]);
    $imgRes  = curl_exec($ch);
    curl_close($ch);
    $imgJson = json_decode($imgRes ?: '{}', true) ?? [];
    if (!empty($imgJson['data']['url'])) {
        $photoUrl = $imgJson['data']['url'];
    }
}

$contactId = null;
$search = ghl('GET', '/contacts/?locationId=' . GHL_LOCATION . '&email=' . urlencode($email));
if (!empty($search['contacts'][0]['id'])) {
    $contactId = $search['contacts'][0]['id'];
    ghl('PUT', '/contacts/' . $contactId, [
        'firstName' => $name,
        'phone'     => $phone,
        'tags'      => ['Memorial Order'],
    ]);
} else {
    $nameParts = explode(' ', $name, 2);
    $create = ghl('POST', '/contacts/', [
        'locationId' => GHL_LOCATION,
        'firstName'  => $nameParts[0],
        'lastName'   => $nameParts[1] ?? '',
        'email'      => $email,
        'phone'      => $phone,
        'tags'       => ['Memorial Order'],
    ]);
    $contactId = $create['contact']['id'] ?? null;
}

if (!$contactId) err('Could not create or find contact in CRM');

$monetaryValue = (float) preg_replace('/[^0-9.]/', '', $totalPrice);
$oppName = 'QR Code Order' . ($memorialName ? ' – ' . $memorialName : '') . ' – ' . $name;

ghl('POST', '/opportunities/', [
    'pipelineId'      => GHL_PIPELINE,
    'pipelineStageId' => GHL_STAGE,
    'contactId'       => $contactId,
    'locationId'      => GHL_LOCATION,
    'name'            => $oppName,
    'monetaryValue'   => $monetaryValue,
    'status'          => 'open',
]);

$noteLines = [
    '=== QR CODE ORDER ===',
    "Memorial : $memorialName",
    "Customer : $name",
    "Email    : $email",
    "Phone    : $phone",
    '',
    '--- Order Details ---',
    $orderDetails,
    '',
    "Total    : $totalPrice",
];
if ($photoUrl)    $noteLines[] = "Photo    : $photoUrl";
$origin = rtrim($b['origin'] ?? 'https://memorial.techgenics.net', '/');
if ($memorialSlug) $noteLines[] = "Memorial : $origin/memorial/$memorialSlug";

ghl('POST', "/contacts/$contactId/notes", [
    'body'   => implode("\n", $noteLines),
    'userId' => '',
]);

ok(['success' => true, 'contactId' => $contactId]);
