<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('POST');
$user = requireOwnerOrAdmin();
verifyCsrfToken();

$data = getJsonInput();
$hostelId = (int) ($data['id'] ?? 0);
if ($hostelId <= 0) {
    jsonResponse(['success' => false, 'message' => 'Hostel ID is required.'], 422);
}

$pdo = getDBConnection();
$check = $pdo->prepare('SELECT owner_id FROM hostels WHERE id = ? LIMIT 1');
$check->execute([$hostelId]);
$existing = $check->fetch();

if (!$existing) {
    jsonResponse(['success' => false, 'message' => 'Hostel not found.'], 404);
}
if ($user['role'] !== 'admin' && (int) $existing['owner_id'] !== $user['id']) {
    jsonResponse(['success' => false, 'message' => 'You can only delete your own hostels.'], 403);
}

$pdo->prepare('DELETE FROM hostels WHERE id = ?')->execute([$hostelId]);
jsonResponse(['success' => true, 'message' => 'Hostel deleted successfully.']);
