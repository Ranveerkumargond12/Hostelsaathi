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
try {
    $pdo->beginTransaction();
    $check = $pdo->prepare('SELECT r.id, h.owner_id FROM rooms r JOIN hostels h ON h.id = r.hostel_id WHERE r.id = ? FOR UPDATE');
    $check->execute([$roomId]);
    $room = $check->fetch();
    if (!$room) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Room not found.'], 404);
    }
    if (!isAdminUser($user) && (int) $room['owner_id'] !== (int) $user['id']) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'You are not allowed to delete this room.'], 403);
    }

    // Preserve booking records by archiving rooms that have booking history.
    $bookingCheck = $pdo->prepare('SELECT COUNT(*) FROM bookings WHERE room_id = ?');
    $bookingCheck->execute([$roomId]);
    if ((int) $bookingCheck->fetchColumn() > 0) {
        $archive = $pdo->prepare('UPDATE rooms SET is_archived = 1, is_published = 0, available_beds = 0 WHERE id = ?');
        $archive->execute([$roomId]);
        $pdo->commit();
        jsonResponse(['success' => true, 'message' => 'Room archived. It is hidden from students, and booking history is preserved.']);
    }

    $imageQuery = $pdo->prepare('SELECT image_path FROM room_images WHERE room_id = ?');
    $imageQuery->execute([$roomId]);
    $imagePaths = $imageQuery->fetchAll(PDO::FETCH_COLUMN);

    $delete = $pdo->prepare('DELETE FROM rooms WHERE id = ?');
    $delete->execute([$roomId]);
    $pdo->commit();

    // Remove only files stored in this API's rooms upload directory.
    $uploadDir = realpath(dirname(__DIR__, 2) . '/uploads/rooms');
    if ($uploadDir !== false) {
        foreach ($imagePaths as $imagePath) {
            $filename = basename((string) $imagePath);
            if ($filename === '' || $filename === '.' || $filename === '..') continue;
            $filePath = $uploadDir . DIRECTORY_SEPARATOR . $filename;
            if (is_file($filePath)) @unlink($filePath);
        }
    }

    jsonResponse(['success' => true, 'message' => 'Room deleted successfully.']);
} catch (Throwable $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Room delete error: ' . $error->getMessage());
    jsonResponse(['success' => false, 'message' => 'Unable to delete this room. Please try again.'], 500);
}
