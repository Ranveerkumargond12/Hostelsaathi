<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('POST');
$user = requireAuth();
verifyCsrfToken();

$data = getJsonInput();
$bookingId = (int) ($data['booking_id'] ?? 0);
$newStatus = sanitizeText($data['status'] ?? '');

if ($bookingId <= 0 || !in_array($newStatus, ['approved', 'rejected', 'cancelled'], true)) {
    jsonResponse(['success' => false, 'message' => 'Valid booking_id and status are required.'], 422);
}

$pdo = getDBConnection();
$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare("
        SELECT b.*, h.owner_id, h.hostel_name, r.available_beds, r.capacity
        FROM bookings b
        JOIN hostels h ON h.id = b.hostel_id
        JOIN rooms r ON r.id = b.room_id
        WHERE b.id = ?
        FOR UPDATE
    ");
    $stmt->execute([$bookingId]);
    $booking = $stmt->fetch();

    if (!$booking) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Booking not found.'], 404);
    }

    $isOwner = ((int) $booking['owner_id'] === $user['id']) || isAdminUser($user);
    $isStudent = ((int) $booking['user_id'] === $user['id']);

    if (in_array($newStatus, ['approved', 'rejected'], true) && !$isOwner) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Only the hostel owner or admin can approve/reject bookings.'], 403);
    }
    if ($newStatus === 'cancelled' && !$isStudent && !$isOwner) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Unauthorized to cancel this booking.'], 403);
    }

    $oldStatus = $booking['booking_status'];
    if ($oldStatus === $newStatus) {
        $pdo->rollBack();
        jsonResponse(['success' => true, 'message' => 'Status already updated.']);
    }

    $reservedRoomCount = max(1, (int) ($booking['number_of_rooms'] ?? 1));
    $inventoryReserved = (int) ($booking['inventory_reserved'] ?? 0) === 1;
    // Pending bookings reserve rooms at submission. Older requests are reserved
    // when approved, and inventory is released exactly once on rejection/cancellation.
    if ($newStatus === 'approved' && !$inventoryReserved) {
        $reserve = $pdo->prepare('UPDATE rooms SET available_beds = available_beds - ? WHERE id = ? AND available_beds >= ?');
        $reserve->execute([$reservedRoomCount, (int) $booking['room_id'], $reservedRoomCount]);
        if ($reserve->rowCount() !== 1) {
            $pdo->rollBack();
            jsonResponse(['success' => false, 'message' => 'Not enough rooms are available to approve this booking.'], 409);
        }
        $pdo->prepare('UPDATE bookings SET inventory_reserved = 1 WHERE id = ?')->execute([$bookingId]);
    } elseif (in_array($newStatus, ['cancelled', 'rejected'], true) && $inventoryReserved) {
        $pdo->prepare('UPDATE rooms SET available_beds = available_beds + ? WHERE id = ?')
            ->execute([$reservedRoomCount, (int) $booking['room_id']]);
        $pdo->prepare('UPDATE bookings SET inventory_reserved = 0 WHERE id = ?')->execute([$bookingId]);
    }

    if ($newStatus === 'cancelled') {
        $pdo->prepare('UPDATE bookings SET booking_status = ?, cancelled_at = NOW() WHERE id = ?')->execute([$newStatus, $bookingId]);
    } else {
        $pdo->prepare('UPDATE bookings SET booking_status = ? WHERE id = ?')->execute([$newStatus, $bookingId]);
    }

    // Mark owner commission eligible once booking is approved (if already paid)
    if ($newStatus === 'approved') {
        $pdo->prepare("UPDATE commission_transactions SET payout_status = 'eligible' WHERE booking_id = ? AND payout_status = 'pending'")
            ->execute([$bookingId]);
    }

    $statusTypeMap = [
        'approved'  => ['type' => 'booking_approved', 'email' => 'booking_approval'],
        'rejected'  => ['type' => 'booking_rejected', 'email' => 'default'],
        'cancelled' => ['type' => 'booking_cancelled', 'email' => 'booking_cancellation'],
    ];
    $meta = $statusTypeMap[$newStatus] ?? ['type' => 'general', 'email' => 'default'];

    createNotification(
        $pdo,
        (int) $booking['user_id'],
        'Booking ' . ucfirst($newStatus),
        "Your booking (#{$bookingId}) at {$booking['hostel_name']} has been $newStatus.",
        [
            'type'              => $meta['type'],
            'booking_id'        => $bookingId,
            'action_url'        => '/my-bookings',
            'channels'          => ['in_app', 'push', 'email', 'whatsapp'],
            'email_template'    => $meta['email'],
            'email_vars'        => ['hostel_name' => $booking['hostel_name'], 'booking_id' => (string) $bookingId],
            'whatsapp_template' => 'booking_status_update',
            'whatsapp_params'   => [(string) $bookingId, $booking['hostel_name'], ucfirst($newStatus)],
        ]
    );

    if ($newStatus === 'cancelled' && (int) $booking['owner_id'] !== $user['id']) {
        createNotification(
            $pdo,
            (int) $booking['owner_id'],
            'Booking Cancelled',
            "Booking #{$bookingId} at {$booking['hostel_name']} was cancelled by the student.",
            [
                'type'       => 'booking_cancelled',
                'booking_id' => $bookingId,
                'action_url' => '/owner/booking-requests',
                'channels'   => ['in_app', 'push', 'email'],
            ]
        );
    }

    $pdo->commit();
    jsonResponse(['success' => true, 'message' => "Booking marked as $newStatus."]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Booking status update error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Unable to update booking status. Please try again.'], 500);
}
