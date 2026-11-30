<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('POST');
$user = requireOwnerOrAdmin();
verifyCsrfToken();

$hostelId = (int) ($_POST['hostel_id'] ?? 0);
if ($hostelId <= 0) {
    jsonResponse(['success' => false, 'message' => 'Valid hostel_id is required.'], 422);
}

$pdo = getDBConnection();
$check = $pdo->prepare('SELECT owner_id FROM hostels WHERE id = ? LIMIT 1');
$check->execute([$hostelId]);
$existing = $check->fetch();

if (!$existing) {
    jsonResponse(['success' => false, 'message' => 'Hostel not found.'], 404);
}
if (!isAdminUser($user) && (int) $existing['owner_id'] !== $user['id']) {
    jsonResponse(['success' => false, 'message' => 'Unauthorized to upload images for this hostel.'], 403);
}

if (empty($_FILES['images'])) {
    jsonResponse(['success' => false, 'message' => 'No image files uploaded.'], 422);
}

$saved = [];
$files = $_FILES['images'];
$count = is_array($files['name']) ? count($files['name']) : 1;

try {
    for ($i = 0; $i < $count; $i++) {
        $fileItem = is_array($files['name']) ? [
            'name'     => $files['name'][$i],
            'type'     => $files['type'][$i],
            'tmp_name' => $files['tmp_name'][$i],
            'error'    => $files['error'][$i],
            'size'     => $files['size'][$i],
        ] : $files;

        $path = validateAndSaveImage($fileItem, 'hostels');
        $saved[] = $path;
    }

    $pdo->beginTransaction();
    $pdo->prepare('UPDATE hostel_images SET is_primary = 0 WHERE hostel_id = ?')->execute([$hostelId]);
    $ins = $pdo->prepare('INSERT INTO hostel_images (hostel_id, image_path, is_primary) VALUES (?, ?, ?)');
    foreach ($saved as $index => $path) {
        $ins->execute([$hostelId, $path, $index === 0 ? 1 : 0]);
    }
    $pdo->commit();

    jsonResponse(['success' => true, 'message' => 'Images uploaded successfully.', 'images' => $saved]);
} catch (RuntimeException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    jsonResponse(['success' => false, 'message' => $e->getMessage()], 422);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Hostel image upload error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Unable to save hostel images.'], 500);
}
