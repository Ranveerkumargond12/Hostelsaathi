<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('POST');
$user = requireOwnerOrAdmin();
verifyCsrfToken();
$data = getJsonInput();
$roomId = (int) ($data['id'] ?? 0);
if ($roomId <= 0) {
    jsonResponse(['success' => false, 'message' => 'Valid room ID is required.'], 422);
}

$pdo = getDBConnection();
$check = $pdo->prepare('SELECT r.id, h.owner_id FROM rooms r JOIN hostels h ON h.id = r.hostel_id WHERE r.id = ? LIMIT 1');
$check->execute([$roomId]);
$room = $check->fetch();
if (!$room) {
    jsonResponse(['success' => false, 'message' => 'Room not found.'], 404);
}
if (!isAdminUser($user) && (int) $room['owner_id'] !== (int) $user['id']) {
    jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 403);
}

$imageCount = $pdo->prepare('SELECT COUNT(*) FROM room_images WHERE room_id = ?');
$imageCount->execute([$roomId]);
$count = (int) $imageCount->fetchColumn();
if ($count < 1 || $count > 5) {
    jsonResponse(['success' => false, 'message' => 'Upload 1 to 5 room photos before publishing.'], 422);
}

$publish = $pdo->prepare('UPDATE rooms SET is_published = 1 WHERE id = ?');
$publish->execute([$roomId]);
jsonResponse(['success' => true, 'message' => 'Room published successfully.']);
