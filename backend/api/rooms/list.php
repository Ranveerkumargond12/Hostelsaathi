<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('GET');
$user = requireOwnerOrAdmin();
$hostelId = isset($_GET['hostel_id']) ? (int) $_GET['hostel_id'] : 0;
if ($hostelId <= 0) {
    jsonResponse(['success' => false, 'message' => 'hostel_id is required.'], 422);
}

$pdo = getDBConnection();
$hostelCheck = $pdo->prepare('SELECT owner_id FROM hostels WHERE id = ? LIMIT 1');
$hostelCheck->execute([$hostelId]);
$hostel = $hostelCheck->fetch();
if (!$hostel || (!isAdminUser($user) && (int) $hostel['owner_id'] !== (int) $user['id'])) {
    jsonResponse(['success' => false, 'message' => 'Hostel not found or unauthorized.'], 404);
}

$stmt = $pdo->prepare("SELECT r.*,
    COALESCE((SELECT ri.image_path FROM room_images ri WHERE ri.room_id = r.id ORDER BY ri.is_primary DESC, ri.id ASC LIMIT 1), '') AS primary_image,
    (SELECT COUNT(*) FROM room_images ri WHERE ri.room_id = r.id) AS image_count
    FROM rooms r WHERE r.hostel_id = ? AND r.is_archived = 0 ORDER BY r.price ASC");
$stmt->execute([$hostelId]);
$rooms = $stmt->fetchAll();
$imagesStmt = $pdo->prepare('SELECT id, image_path, is_primary FROM room_images WHERE room_id = ? ORDER BY is_primary DESC, id ASC');
foreach ($rooms as &$room) {
    $imagesStmt->execute([(int) $room['id']]);
    $room['images'] = $imagesStmt->fetchAll();
}
unset($room);

jsonResponse(['success' => true, 'rooms' => $rooms]);
