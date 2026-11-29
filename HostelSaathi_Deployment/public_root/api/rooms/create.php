<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('POST');
$user = requireOwnerOrAdmin();
verifyCsrfToken();

$data = getJsonInput();
$hostelId    = (int) ($data['hostel_id'] ?? 0);
$roomType    = sanitizeText($data['room_type'] ?? 'Double Sharing');
$price       = (float) ($data['price'] ?? 0);
$capacity    = max(1, (int) ($data['capacity'] ?? 2));
$availBeds   = max(0, min((int) ($data['available_beds'] ?? $capacity), $capacity));
$isAc        = (int) (bool) ($data['is_ac'] ?? false);
$attached    = (int) (bool) ($data['attached_bathroom'] ?? true);
$furnishing  = sanitizeText($data['furnishing'] ?? 'Furnished');
$description = sanitizeText($data['description'] ?? '');
$facilities  = sanitizeText($data['facilities'] ?? '');

if ($hostelId <= 0 || $price <= 0) {
    jsonResponse(['success' => false, 'message' => 'Valid hostel_id and price are required.'], 422);
}

$pdo = getDBConnection();
$check = $pdo->prepare('SELECT owner_id FROM hostels WHERE id = ? LIMIT 1');
$check->execute([$hostelId]);
$hostel = $check->fetch();

if (!$hostel) {
    jsonResponse(['success' => false, 'message' => 'Hostel not found.'], 404);
}
if ($user['role'] !== 'admin' && (int) $hostel['owner_id'] !== $user['id']) {
    jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 403);
}

$stmt = $pdo->prepare("
    INSERT INTO rooms (hostel_id, room_type, price, capacity, available_beds, is_ac, attached_bathroom, furnishing, description, facilities)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
");
$stmt->execute([$hostelId, $roomType, $price, $capacity, $availBeds, $isAc, $attached, $furnishing, $description, $facilities]);

jsonResponse(['success' => true, 'message' => 'Room added successfully.', 'room_id' => (int) $pdo->lastInsertId()], 201);
