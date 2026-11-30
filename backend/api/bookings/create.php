<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';
require_once __DIR__ . '/../../services/NotificationService.php';

requireMethod('POST');
$user = requireAuth();
if ($user['role'] !== 'student') {
    jsonResponse(['success' => false, 'message' => 'Only student accounts can submit a room booking request.'], 403);
}
verifyCsrfToken();

$data = getJsonInput();
$hostelId     = (int) ($data['hostel_id'] ?? 0);
$roomId       = (int) ($data['room_id'] ?? 0);
$checkIn      = sanitizeText($data['check_in'] ?? '');
$checkOut     = sanitizeText($data['check_out'] ?? '');
$roomCount    = max(1, (int) ($data['number_of_rooms'] ?? $data['number_of_beds'] ?? 1));
$requirements = sanitizeText($data['special_requirements'] ?? '');
$contactPhone = preg_replace('/[^0-9+]/', '', sanitizeText($data['contact_phone'] ?? ''));

if ($hostelId <= 0 || $roomId <= 0 || $checkIn === '') {
    jsonResponse(['success' => false, 'message' => 'Hostel, room, and check-in date are required.'], 422);
}
$dt = DateTime::createFromFormat('Y-m-d', $checkIn);
if (!$dt || $dt->format('Y-m-d') !== $checkIn) {
    jsonResponse(['success' => false, 'message' => 'Invalid check-in date format. Use YYYY-MM-DD.'], 422);
}
if ($checkIn < date('Y-m-d')) {
    jsonResponse(['success' => false, 'message' => 'Check-in date cannot be in the past.'], 422);
}
$checkOutVal = null;
if ($checkOut !== '') {
    $dtOut = DateTime::createFromFormat('Y-m-d', $checkOut);
    if (!$dtOut || $dtOut->format('Y-m-d') !== $checkOut || $checkOut <= $checkIn) {
        jsonResponse(['success' => false, 'message' => 'Check-out date must be after check-in date.'], 422);
    }
    $checkOutVal = $checkOut;
}

$pdo = getDBConnection();
$pdo->beginTransaction();

try {
    $dupStmt = $pdo->prepare("
        SELECT id FROM bookings
        WHERE user_id = ? AND room_id = ? AND booking_status IN ('pending', 'approved')
        LIMIT 1
    ");
    $dupStmt->execute([$user['id'], $roomId]);
    if ($dupStmt->fetch()) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'You already have an active or pending booking for this room.'], 409);
    }

    $stmt = $pdo->prepare("
        SELECT r.id, r.room_type, r.price, r.capacity, r.available_beds, h.id AS hostel_id, h.hostel_name, h.owner_id, h.approval_status
        FROM rooms r
        JOIN hostels h ON h.id = r.hostel_id
        WHERE r.id = ? AND h.id = ? AND r.is_published = 1 AND r.is_available = 1 AND r.is_archived = 0
        FOR UPDATE
    ");
    $stmt->execute([$roomId, $hostelId]);
    $room = $stmt->fetch();

    if (!$room || $room['approval_status'] !== 'approved') {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Selected room or hostel is not available.'], 404);
    }

    if ((int) $room['available_beds'] < $roomCount) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Only ' . (int) $room['available_beds'] . ' rooms are currently available.'], 409);
    }

    // Reserve the requested rooms while this row is locked so concurrent
    // booking requests cannot exceed the available inventory.
    $reserve = $pdo->prepare('UPDATE rooms SET available_beds = available_beds - ? WHERE id = ? AND available_beds >= ?');
    $reserve->execute([$roomCount, $roomId, $roomCount]);
    if ($reserve->rowCount() !== 1) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Not enough rooms are available. Please refresh and try again.'], 409);
    }

    $totalAmount = round((float) $room['price'] * $roomCount, 2);

    $ins = $pdo->prepare("
        INSERT INTO bookings (user_id, hostel_id, room_id, check_in, check_out, number_of_beds, number_of_rooms, inventory_reserved, total_amount, special_requirements, contact_phone, booking_status, payment_status)
        VALUES (?, ?, ?, ?, ?, 1, ?, 1, ?, ?, ?, 'pending', 'unpaid')
    ");
    $ins->execute([$user['id'], $hostelId, $roomId, $checkIn, $checkOutVal, $roomCount, $totalAmount, $requirements, $contactPhone]);
    $bookingId = (int) $pdo->lastInsertId();

    createNotification(
        $pdo,
        (int) $room['owner_id'],
        'New Booking Request',
        "You received a request for $roomCount room(s) of {$room['room_type']} at {$room['hostel_name']}.",
        [
            'type'           => 'new_booking_request',
            'booking_id'     => $bookingId,
            'action_url'     => '/owner/booking-requests',
            'channels'       => ['in_app', 'push', 'email'],
            'email_template' => 'owner_booking_alert',
            'email_vars'     => ['hostel_name' => $room['hostel_name'], 'booking_id' => (string) $bookingId],
        ]
    );
    createNotification(
        $pdo,
        $user['id'],
        'Booking Request Submitted',
        "Your booking request (#{$bookingId}) for {$room['hostel_name']} is pending owner approval.",
        [
            'type'              => 'booking_submitted',
            'booking_id'        => $bookingId,
            'action_url'        => '/my-bookings',
            'channels'          => ['in_app', 'push', 'email', 'whatsapp'],
            'email_template'    => 'booking_confirmation',
            'email_vars'        => ['hostel_name' => $room['hostel_name'], 'booking_id' => (string) $bookingId, 'check_in' => $checkIn],
            'whatsapp_template' => 'booking_confirmation',
            'whatsapp_params'   => [$user['full_name'] ?? 'Student', (string) $bookingId, $room['hostel_name']],
        ]
    );
    NotificationService::notifyAdmins(
        $pdo,
        'admin_booking_alert',
        'New Booking Submitted',
        "Booking #{$bookingId} submitted for {$room['hostel_name']} (₹" . number_format($totalAmount, 2) . ").",
        ['booking_id' => $bookingId, 'action_url' => '/admin/bookings']
    );

    $pdo->commit();
    jsonResponse([
        'success'      => true,
        'message'      => 'Booking request submitted! Proceed to payment to confirm.',
        'booking_id'   => $bookingId,
        'total_amount' => $totalAmount,
    ], 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Booking create error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Unable to process booking request. Please try again.'], 500);
}
