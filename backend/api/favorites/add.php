<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('POST');
$user = requireAuth();
verifyCsrfToken();

$data = getJsonInput();
$hostelId = (int) ($data['hostel_id'] ?? 0);
if ($hostelId <= 0) {
    jsonResponse(['success' => false, 'message' => 'Valid hostel_id is required.'], 422);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare('INSERT IGNORE INTO favorites (user_id, hostel_id) VALUES (?, ?)');
$stmt->execute([$user['id'], $hostelId]);

jsonResponse(['success' => true, 'message' => 'Added to saved hostels.']);
