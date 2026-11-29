<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';
require_once __DIR__ . '/../../services/PushService.php';

requireMethod('GET');
$user = requireAuth();
$cfg  = PushService::getConfig();

$pdo = getDBConnection();
$stmt = $pdo->prepare('SELECT COUNT(*) FROM push_subscriptions WHERE user_id = ? AND is_active = 1');
$stmt->execute([$user['id']]);
$activeCount = (int) $stmt->fetchColumn();

jsonResponse([
    'success'          => true,
    'push_enabled'     => PushService::isConfigured(),
    'vapid_public_key' => $cfg['public_key'],
    'subscribed_count' => $activeCount,
]);
