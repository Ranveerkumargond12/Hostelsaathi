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

$pdo = getDBConnection();
if ($endpoint !== '') {
    $stmt = $pdo->prepare('UPDATE push_subscriptions SET is_active = 0 WHERE user_id = ? AND endpoint_hash = ?');
    $stmt->execute([$user['id'], hash('sha256', $endpoint)]);
} else {
    $stmt = $pdo->prepare('UPDATE push_subscriptions SET is_active = 0 WHERE user_id = ?');
    $stmt->execute([$user['id']]);
}

jsonResponse(['success' => true, 'message' => 'Push notifications disabled.']);
