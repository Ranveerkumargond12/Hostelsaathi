<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('POST');
$user = requireOwnerOrAdmin();
verifyCsrfToken();

$roomId = (int) ($_POST['room_id'] ?? 0);
if ($roomId <= 0 || empty($_FILES['images'])) {
    jsonResponse(['success' => false, 'message' => 'Room and at least one photo are required.'], 422);
}

$pdo = getDBConnection();
$check = $pdo->prepare('SELECT r.id, h.owner_id, r.is_published FROM rooms r JOIN hostels h ON h.id = r.hostel_id WHERE r.id = ? LIMIT 1');
$check->execute([$roomId]);
$room = $check->fetch();
if (!$room) {
    jsonResponse(['success' => false, 'message' => 'Room not found.'], 404);
}
if (!isAdminUser($user) && (int) $room['owner_id'] !== (int) $user['id']) {
    jsonResponse(['success' => false, 'message' => 'Unauthorized to upload photos for this room.'], 403);
}
if ((int) $room['is_published'] === 1) {
    jsonResponse(['success' => false, 'message' => 'Published room photos cannot be changed from this form.'], 409);
}

$files = $_FILES['images'];
$count = is_array($files['name']) ? count($files['name']) : 1;
$existingCountStmt = $pdo->prepare('SELECT COUNT(*) FROM room_images WHERE room_id = ?');
$existingCountStmt->execute([$roomId]);
$existingCount = (int) $existingCountStmt->fetchColumn();
if ($count < 1 || $existingCount + $count > 5) {
    jsonResponse(['success' => false, 'message' => 'A room can have a maximum of 5 photos.'], 422);
}

$saved = [];
try {
    for ($i = 0; $i < $count; $i++) {
        $fileItem = is_array($files['name']) ? [
            'name' => $files['name'][$i],
            'type' => $files['type'][$i],
            'tmp_name' => $files['tmp_name'][$i],
            'error' => $files['error'][$i],
            'size' => $files['size'][$i],
        ] : $files;
        $saved[] = validateAndSaveImage($fileItem, 'rooms');
    }

    $pdo->beginTransaction();
    $insert = $pdo->prepare('INSERT INTO room_images (room_id, image_path, is_primary) VALUES (?, ?, ?)');
    foreach ($saved as $index => $path) {
        $insert->execute([$roomId, $path, $existingCount === 0 && $index === 0 ? 1 : 0]);
    }
    $pdo->commit();
    jsonResponse(['success' => true, 'message' => 'Room photos uploaded.', 'images' => $saved]);
} catch (RuntimeException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    jsonResponse(['success' => false, 'message' => $e->getMessage()], 422);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Room image upload error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Unable to save room photos.'], 500);
}
