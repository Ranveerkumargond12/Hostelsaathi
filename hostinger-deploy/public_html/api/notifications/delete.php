<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('POST');
$user = requireAuth();
verifyCsrfToken();

$data = getJsonInput();
$notifId = (int) ($data['id'] ?? 0);

if ($notifId <= 0) {
    jsonResponse(['success' => false, 'message' => 'Valid notification id is required.'], 422);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?');
$stmt->execute([$notifId, $user['id']]);

if ($stmt->rowCount() === 0) {
    jsonResponse(['success' => false, 'message' => 'Notification not found.'], 404);
}

jsonResponse(['success' => true, 'message' => 'Notification deleted.']);
