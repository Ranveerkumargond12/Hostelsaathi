<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/razorpay.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('POST');
$user = requireAuth();
verifyCsrfToken();

$data = getJsonInput();
$bookingId = (int) ($data['booking_id'] ?? 0);
if ($bookingId <= 0) {
    jsonResponse(['success' => false, 'message' => 'Valid booking_id is required.'], 422);
}

$pdo = getDBConnection();
$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare("
        SELECT b.*, r.price AS room_price, r.room_type, h.hostel_name,
               u.full_name, u.email, u.phone
        FROM bookings b
        JOIN rooms r ON r.id = b.room_id
        JOIN hostels h ON h.id = b.hostel_id
        JOIN users u ON u.id = b.user_id
        WHERE b.id = ?
        FOR UPDATE
    ");
    $stmt->execute([$bookingId]);
    $booking = $stmt->fetch();

    if (!$booking) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Booking not found.'], 404);
    }
    if ((int) $booking['user_id'] !== $user['id'] && !isAdminUser($user)) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Unauthorized to pay for this booking.'], 403);
    }
    if (in_array($booking['booking_status'], ['cancelled', 'rejected'], true)) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Cannot pay for a cancelled or rejected booking.'], 409);
    }
    if ($booking['payment_status'] === 'paid') {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'This booking is already paid.'], 409);
    }

    // Server-side authoritative amount calculation
    $amountInr = round((float) $booking['room_price'] * max(1, (int) ($booking['number_of_rooms'] ?? 1)), 2);
    if ((float) $booking['total_amount'] <= 0) {
        $pdo->prepare('UPDATE bookings SET total_amount = ? WHERE id = ?')->execute([$amountInr, $bookingId]);
    } else {
        $amountInr = round((float) $booking['total_amount'], 2);
    }

    // Reuse existing unpaid 'created' order if same amount, else create a new Razorpay order
    $cfg = getRazorpayConfig();
    $existingStmt = $pdo->prepare("
        SELECT id, razorpay_order_id, amount
        FROM payments
        WHERE booking_id = ? AND payment_status = 'created'
        ORDER BY id DESC
        LIMIT 1
    ");
    $existingStmt->execute([$bookingId]);
    $existingPayment = $existingStmt->fetch();

    if ($existingPayment && round((float) $existingPayment['amount'], 2) === $amountInr) {
        $pdo->prepare("UPDATE bookings SET payment_status = 'pending' WHERE id = ?")->execute([$bookingId]);
        $pdo->commit();

        jsonResponse([
            'success'      => true,
            'reused'       => true,
            'key_id'       => $cfg['key_id'],
            'order_id'     => $existingPayment['razorpay_order_id'],
            'amount'       => (int) round($amountInr * 100),
            'amount_inr'   => $amountInr,
            'currency'     => 'INR',
            'sandbox'      => strpos($existingPayment['razorpay_order_id'], 'order_test_') === 0 || strpos($existingPayment['razorpay_order_id'], 'order_sandbox_') === 0 || isDemoPaymentMode($cfg['key_id']),
            'demo_mode'    => isDemoPaymentMode($cfg['key_id']),
            'booking_id'   => $bookingId,
            'hostel_name'  => $booking['hostel_name'],
            'room_type'    => $booking['room_type'],
            'prefill'      => [
                'name'    => $booking['full_name'],
                'email'   => $booking['email'],
                'contact' => $booking['contact_phone'] ?: $booking['phone'],
            ],
        ], 200);
    }

    $order = createRazorpayOrder($amountInr, 'HS_BK_' . $bookingId . '_' . time(), [
        'booking_id'  => (string) $bookingId,
        'hostel_name' => $booking['hostel_name'],
    ]);

    $ins = $pdo->prepare("
        INSERT INTO payments (booking_id, user_id, razorpay_order_id, amount, currency, payment_status)
        VALUES (?, ?, ?, ?, 'INR', 'created')
    ");
    $ins->execute([$bookingId, (int) $booking['user_id'], $order['id'], $amountInr]);
    $paymentRowId = (int) $pdo->lastInsertId();

    $pdo->prepare("UPDATE bookings SET payment_status = 'pending' WHERE id = ?")->execute([$bookingId]);
    logPaymentAudit($pdo, $user['id'], 'ORDER_CREATED', 'payment', $paymentRowId, [
        'booking_id' => $bookingId,
        'order_id'   => $order['id'],
        'amount'     => $amountInr,
    ]);

    $pdo->commit();

    jsonResponse([
        'success'      => true,
        'key_id'       => $cfg['key_id'],
        'order_id'     => $order['id'],
        'amount'       => (int) round($amountInr * 100),
        'amount_inr'   => $amountInr,
        'currency'     => 'INR',
        'sandbox'      => !empty($order['sandbox']),
        'demo_mode'    => isDemoPaymentMode($cfg['key_id']),
        'booking_id'   => $bookingId,
        'hostel_name'  => $booking['hostel_name'],
        'room_type'    => $booking['room_type'],
        'prefill'      => [
            'name'    => $booking['full_name'],
            'email'   => $booking['email'],
            'contact' => $booking['contact_phone'] ?: $booking['phone'],
        ],
    ], 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Create order error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => $e instanceof RuntimeException ? $e->getMessage() : 'Unable to initialize payment order.'], 500);
}
