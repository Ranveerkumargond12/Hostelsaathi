<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';
require_once __DIR__ . '/../../services/NotificationService.php';

requireMethod('POST');
$user = requireOwnerOrAdmin();
verifyCsrfToken();

$data = getJsonInput();

$hostelName   = sanitizeText($data['hostel_name'] ?? '');
$city         = sanitizeText($data['city'] ?? '');
$locality     = sanitizeText($data['locality'] ?? '');
$address      = sanitizeText($data['address'] ?? '');
$description  = sanitizeText($data['description'] ?? '');
$genderType   = sanitizeText($data['gender_type'] ?? 'boys');
$monthlyRent  = (float) ($data['monthly_rent'] ?? 0);
$contactPhone = preg_replace('/[^0-9+]/', '', sanitizeText($data['contact_phone'] ?? ''));
$propertyType = sanitizeText($data['property_type'] ?? 'hostel');
$contactPerson = sanitizeText($data['contact_person_name'] ?? '');
$alternateContactPhone = preg_replace('/[^0-9+]/', '', sanitizeText($data['alternate_contact_phone'] ?? ''));
$contactEmail = sanitizeText($data['contact_email'] ?? '');
$country = sanitizeText($data['country'] ?? 'India');
$state = sanitizeText($data['state'] ?? '');
$nearbyLandmark = sanitizeText($data['nearby_landmark'] ?? '');
$nearbyCol    = sanitizeText($data['nearby_college'] ?? '');
$distCol      = sanitizeText($data['distance_from_college'] ?? '');
$nearbyTrans  = sanitizeText($data['nearby_transport'] ?? '');
$rules        = sanitizeText($data['hostel_rules'] ?? '');
$facilityIds  = is_array($data['facility_ids'] ?? null) ? $data['facility_ids'] : [];
$imageUrl     = sanitizeText($data['image_url'] ?? '');

if ($hostelName === '' || $city === '' || $locality === '' || $address === '' || $monthlyRent <= 0 || $contactPerson === '' || $contactPhone === '' || $contactEmail === '' || $country === '' || $state === '' || $nearbyLandmark === '') {
    jsonResponse(['success' => false, 'message' => 'Please fill all required hostel, contact, and location details.'], 422);
}
if (!in_array($genderType, ['boys', 'girls', 'co-living'], true)) {
    $genderType = 'boys';
}
if (!in_array($propertyType, ['hostel', 'hotel', 'pg', 'apartment', 'flat'], true)) {
    $propertyType = 'hostel';
}

$slug = slugify($hostelName . '-' . $city) . '-' . substr(bin2hex(random_bytes(3)), 0, 5);
$approvalStatus = isAdminUser($user) ? 'approved' : 'pending';

$pdo = getDBConnection();
$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare("
        INSERT INTO hostels
        (owner_id, hostel_name, slug, city, locality, address, description, gender_type, monthly_rent, contact_phone,
         property_type, contact_person_name, alternate_contact_phone, contact_email, country, state, nearby_landmark,
         nearby_college, distance_from_college, nearby_transport, hostel_rules, approval_status, availability)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ");
    $stmt->execute([
        $user['id'], $hostelName, $slug, $city, $locality, $address, $description,
        $genderType, $monthlyRent, $contactPhone, $propertyType, $contactPerson, $alternateContactPhone,
        $contactEmail, $country, $state, $nearbyLandmark, $nearbyCol, $distCol, $nearbyTrans, $rules, $approvalStatus
    ]);
    $hostelId = (int) $pdo->lastInsertId();

    if (!empty($facilityIds)) {
        $facIns = $pdo->prepare('INSERT IGNORE INTO hostel_facilities (hostel_id, facility_id) VALUES (?, ?)');
        foreach ($facilityIds as $fid) {
            $facIns->execute([$hostelId, (int) $fid]);
        }
    }

    if ($imageUrl !== '') {
        $imgIns = $pdo->prepare('INSERT INTO hostel_images (hostel_id, image_path, is_primary) VALUES (?, ?, 1)');
        $imgIns->execute([$hostelId, $imageUrl]);
    }

    // Notify admin if pending
    if ($approvalStatus === 'pending') {
        NotificationService::notifyAdmins(
            $pdo,
            'new_hostel_submitted',
            'New Hostel Pending Approval',
            "$hostelName in $city has been submitted for approval.",
            ['action_url' => '/admin/hostels']
        );
    }

    $pdo->commit();
    jsonResponse([
        'success'   => true,
        'message'   => $approvalStatus === 'approved' ? 'Hostel created and published.' : 'Hostel submitted for admin approval.',
        'hostel_id' => $hostelId,
        'slug'      => $slug,
    ], 201);
} catch (Throwable $e) {
    $pdo->rollBack();
    error_log('Hostel create error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Unable to create hostel. Please try again.'], 500);
}
