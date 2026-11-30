<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('POST');
$user = requireOwnerOrAdmin();
verifyCsrfToken();

$data = getJsonInput();
$roomId      = (int) ($data['id'] ?? 0);
$roomType    = sanitizeText($data['room_type'] ?? 'Double Sharing');
$price       = (float) ($data['price'] ?? 0);
$capacity    = max(1, (int) ($data['capacity'] ?? 1));
$availBeds   = max(0, min((int) ($data['available_beds'] ?? 0), $capacity));
$isAc        = (int) (bool) ($data['is_ac'] ?? false);
$attached    = (int) (bool) ($data['attached_bathroom'] ?? true);
$furnishing  = sanitizeText($data['furnishing'] ?? 'Furnished');
$description = sanitizeText($data['description'] ?? '');
$facilities  = sanitizeText($data['facilities'] ?? '');
$isAvailable = (int) (bool) ($data['is_available'] ?? true);

if ($roomId <= 0 || $price <= 0) {
    jsonResponse(['success' => false, 'message' => 'Valid room ID and price are required.'], 422);
}

$pdo = getDBConnection();
$check = $pdo->prepare('SELECT r.id, h.owner_id FROM rooms r JOIN hostels h ON h.id = r.hostel_id WHERE r.id = ? LIMIT 1');
$check->execute([$roomId]);
$row = $check->fetch();

if (!$row) {
    jsonResponse(['success' => false, 'message' => 'Room not found.'], 404);
}
if (!isAdminUser($user) && (int) $row['owner_id'] !== $user['id']) {
    jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 403);
}

$stmt = $pdo->prepare("
    UPDATE rooms SET
        room_type = ?, price = ?, capacity = ?, available_beds = ?,
        is_ac = ?, attached_bathroom = ?, furnishing = ?, description = ?, facilities = ?, is_available = ?
    WHERE id = ?
");
$stmt->execute([$roomType, $price, $capacity, $availBeds, $isAc, $attached, $furnishing, $description, $facilities, $isAvailable, $roomId]);

jsonResponse(['success' => true, 'message' => 'Room updated successfully.']);
