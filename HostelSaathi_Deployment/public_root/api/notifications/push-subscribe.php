<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('POST');
$user = requireAuth();
verifyCsrfToken();

$data     = getJsonInput();
$endpoint = trim((string) ($data['endpoint'] ?? ''));
$keys     = is_array($data['keys'] ?? null) ? $data['keys'] : [];
$p256dh   = trim((string) ($keys['p256dh'] ?? ''));
$authKey  = trim((string) ($keys['auth'] ?? ''));

if (!filter_var($endpoint, FILTER_VALIDATE_URL) || $p256dh === '' || $authKey === '') {
    jsonResponse(['success' => false, 'message' => 'Valid push subscription endpoint and keys are required.'], 422);
}

$endpointHash = hash('sha256', $endpoint);
$userAgent    = substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250);

$pdo = getDBConnection();
$stmt = $pdo->prepare("
    INSERT INTO push_subscriptions (user_id, endpoint, endpoint_hash, p256dh, auth_key, user_agent, is_active)
    VALUES (?, ?, ?, ?, ?, ?, 1)
    ON DUPLICATE KEY UPDATE
      user_id = VALUES(user_id),
      endpoint = VALUES(endpoint),
      p256dh = VALUES(p256dh),
      auth_key = VALUES(auth_key),
      user_agent = VALUES(user_agent),
      is_active = 1
");
$stmt->execute([$user['id'], substr($endpoint, 0, 500), $endpointHash, substr($p256dh, 0, 255), substr($authKey, 0, 255), $userAgent]);

jsonResponse(['success' => true, 'message' => 'Push notifications enabled for this browser.'], 201);
