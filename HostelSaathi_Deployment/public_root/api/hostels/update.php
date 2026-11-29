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
    jsonResponse(['success' => false, 'message' => 'You can only update your own hostels.'], 403);
}

$hostelName   = sanitizeText($data['hostel_name'] ?? '');
$city         = sanitizeText($data['city'] ?? '');
$locality     = sanitizeText($data['locality'] ?? '');
$address      = sanitizeText($data['address'] ?? '');
$description  = sanitizeText($data['description'] ?? '');
$genderType   = sanitizeText($data['gender_type'] ?? 'boys');
$monthlyRent  = (float) ($data['monthly_rent'] ?? 0);
$contactPhone = preg_replace('/[^0-9+]/', '', sanitizeText($data['contact_phone'] ?? ''));
$nearbyCol    = sanitizeText($data['nearby_college'] ?? '');
$distCol      = sanitizeText($data['distance_from_college'] ?? '');
$nearbyTrans  = sanitizeText($data['nearby_transport'] ?? '');
$rules        = sanitizeText($data['hostel_rules'] ?? '');
$availability = isset($data['availability']) ? (int) (bool) $data['availability'] : 1;

$stmt = $pdo->prepare("
    UPDATE hostels SET
        hostel_name = ?, city = ?, locality = ?, address = ?, description = ?,
        gender_type = ?, monthly_rent = ?, contact_phone = ?,
        nearby_college = ?, distance_from_college = ?, nearby_transport = ?,
        hostel_rules = ?, availability = ?
    WHERE id = ?
");
$stmt->execute([
    $hostelName, $city, $locality, $address, $description,
    $genderType, $monthlyRent, $contactPhone,
    $nearbyCol, $distCol, $nearbyTrans, $rules, $availability, $hostelId
]);

if (isset($data['facility_ids']) && is_array($data['facility_ids'])) {
    $pdo->prepare('DELETE FROM hostel_facilities WHERE hostel_id = ?')->execute([$hostelId]);
    $facIns = $pdo->prepare('INSERT IGNORE INTO hostel_facilities (hostel_id, facility_id) VALUES (?, ?)');
    foreach ($data['facility_ids'] as $fid) {
        $facIns->execute([$hostelId, (int) $fid]);
    }
}

jsonResponse(['success' => true, 'message' => 'Hostel updated successfully.']);
