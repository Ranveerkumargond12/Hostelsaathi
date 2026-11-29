<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('GET');
$user = requireAuth();

$pdo = getDBConnection();
$stmt = $pdo->prepare('SELECT COUNT(*) AS unread_count, COALESCE(MAX(id), 0) AS latest_id FROM notifications WHERE user_id = ? AND is_read = 0');
$stmt->execute([$user['id']]);
$row = $stmt->fetch();

jsonResponse([
    'success'      => true,
    'unread_count' => (int) ($row['unread_count'] ?? 0),
    'latest_id'    => (int) ($row['latest_id'] ?? 0),
]);
