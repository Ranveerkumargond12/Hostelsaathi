<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/razorpay.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';
require_once __DIR__ . '/../../services/NotificationService.php';

requireMethod('POST');
$user = requireAuth();
verifyCsrfToken();

$data = getJsonInput();
$orderId   = sanitizeText($data['razorpay_order_id'] ?? '');
$paymentId = sanitizeText($data['razorpay_payment_id'] ?? '');
$signature = sanitizeText($data['razorpay_signature'] ?? '');
$action    = sanitizeText($data['action'] ?? 'verify');
$reason    = sanitizeText($data['reason'] ?? '');
$method    = sanitizeText($data['payment_method'] ?? 'razorpay');

if ($orderId === '') {
    jsonResponse(['success' => false, 'message' => 'razorpay_order_id is required.'], 422);
}

$pdo = getDBConnection();
$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare("
        SELECT p.*, b.hostel_id, b.booking_status, h.hostel_name, h.owner_id
        FROM payments p
        JOIN bookings b ON b.id = p.booking_id
        JOIN hostels h ON h.id = b.hostel_id
        WHERE p.razorpay_order_id = ?
        FOR UPDATE
    ");
    $stmt->execute([$orderId]);
    $payment = $stmt->fetch();

    if (!$payment) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Payment order not found.'], 404);
    }
    if ((int) $payment['user_id'] !== $user['id'] && $user['role'] !== 'admin') {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Unauthorized for this payment order.'], 403);
    }

    // Handle explicit failure / cancellation report
    if ($action === 'failed') {
        if ($payment['payment_status'] !== 'paid') {
            $pdo->prepare("UPDATE payments SET payment_status = 'failed', failure_reason = ? WHERE id = ?")
                ->execute([$reason ?: 'Payment failed or cancelled by user', (int) $payment['id']]);
            $pdo->prepare("UPDATE bookings SET payment_status = 'failed' WHERE id = ? AND payment_status != 'paid'")
                ->execute([(int) $payment['booking_id']]);
            createNotification(
                $pdo,
                (int) $payment['user_id'],
                'Payment Failed',
                "Your payment for {$payment['hostel_name']} (Booking #{$payment['booking_id']}) was not completed.",
                [
                    'type'       => 'payment_failed',
                    'booking_id' => (int) $payment['booking_id'],
                    'payment_id' => (int) $payment['id'],
                    'action_url' => '/checkout/' . (int) $payment['booking_id'],
                    'dedup_key'  => 'pay_fail_' . (int) $payment['id'],
                    'channels'   => ['in_app', 'push'],
                ]
            );
            NotificationService::notifyAdmins(
                $pdo,
                'admin_payment_failed',
                'Payment Failed',
                "Payment failed for Booking #{$payment['booking_id']} ({$payment['hostel_name']}).",
                ['booking_id' => (int) $payment['booking_id'], 'payment_id' => (int) $payment['id'], 'action_url' => '/admin/payments']
            );
            logPaymentAudit($pdo, $user['id'], 'PAYMENT_FAILED', 'payment', (int) $payment['id'], ['reason' => $reason]);
        }
        $pdo->commit();
        jsonResponse(['success' => false, 'recorded' => true, 'message' => $reason ?: 'Payment was not completed.'], 200);
    }

    // Idempotent check: already paid
    if ($payment['payment_status'] === 'paid' && (int) $payment['signature_verified'] === 1) {
        $pdo->commit();
        jsonResponse([
            'success'    => true,
            'message'    => 'Payment already verified.',
            'payment_id' => $payment['razorpay_payment_id'],
            'booking_id' => (int) $payment['booking_id'],
        ]);
    }

    if ($action === 'demo_pay') {
        if (!isDemoPaymentMode()) {
            $pdo->rollBack();
            jsonResponse(['success' => false, 'message' => 'Demo payment mode is disabled.'], 403);
        }
        $paymentId = 'pay_demo_' . bin2hex(random_bytes(8));
        $signature = 'demo_verified_' . hash('sha256', $orderId . '|' . $paymentId);
        $method    = 'demo';
    } else {
        if ($paymentId === '' || $signature === '') {
            $pdo->rollBack();
            jsonResponse(['success' => false, 'message' => 'razorpay_payment_id and razorpay_signature are required.'], 422);
        }

        if (!verifyRazorpayPaymentSignature($orderId, $paymentId, $signature)) {
            $pdo->prepare("UPDATE payments SET payment_status = 'failed', failure_reason = 'Invalid HMAC signature' WHERE id = ?")
                ->execute([(int) $payment['id']]);
            logPaymentAudit($pdo, $user['id'], 'INVALID_SIGNATURE', 'payment', (int) $payment['id'], ['order_id' => $orderId]);
            $pdo->commit();
            jsonResponse(['success' => false, 'message' => 'Payment signature verification failed.'], 400);
        }
    }

    $upd = $pdo->prepare("
        UPDATE payments
        SET razorpay_payment_id = ?, razorpay_signature = ?, payment_status = 'paid',
            payment_method = ?, signature_verified = 1, failure_reason = NULL
        WHERE id = ?
    ");
    $upd->execute([$paymentId, $signature, $method, (int) $payment['id']]);

    $pdo->prepare("UPDATE bookings SET payment_status = 'paid' WHERE id = ?")
        ->execute([(int) $payment['booking_id']]);

    $payment['razorpay_payment_id'] = $paymentId;
    upsertCommissionForPayment($pdo, $payment);

    $amtFmt = number_format((float) $payment['amount'], 2);
    createNotification(
        $pdo,
        (int) $payment['user_id'],
        'Payment Successful',
        "Your payment of ₹{$amtFmt} for {$payment['hostel_name']} is verified.",
        [
            'type'              => 'payment_success',
            'booking_id'        => (int) $payment['booking_id'],
            'payment_id'        => (int) $payment['id'],
            'action_url'        => '/my-bookings',
            'dedup_key'         => 'pay_ok_' . (int) $payment['id'],
            'channels'          => ['in_app', 'push', 'email', 'whatsapp'],
            'email_template'    => 'payment_confirmation',
            'email_vars'        => ['hostel_name' => $payment['hostel_name'], 'booking_id' => (string) $payment['booking_id'], 'amount' => $amtFmt],
            'whatsapp_template' => 'payment_confirmation',
            'whatsapp_params'   => [$amtFmt, $payment['hostel_name'], (string) $payment['booking_id']],
        ]
    );
    createNotification(
        $pdo,
        (int) $payment['owner_id'],
        'Booking Payment Received',
        "Payment of ₹{$amtFmt} received for {$payment['hostel_name']} (Booking #{$payment['booking_id']}).",
        [
            'type'       => 'owner_payment_received',
            'booking_id' => (int) $payment['booking_id'],
            'payment_id' => (int) $payment['id'],
            'action_url' => '/owner/booking-requests',
            'dedup_key'  => 'owner_pay_ok_' . (int) $payment['id'],
            'channels'   => ['in_app', 'push', 'email'],
        ]
    );
    NotificationService::notifyAdmins(
        $pdo,
        'admin_payment_received',
        'Payment Received',
        "Payment of ₹{$amtFmt} verified for Booking #{$payment['booking_id']} ({$payment['hostel_name']}).",
        [
            'booking_id' => (int) $payment['booking_id'],
            'payment_id' => (int) $payment['id'],
            'action_url' => '/admin/payments',
            'dedup_key'  => 'adm_pay_ok_' . (int) $payment['id'],
        ]
    );

    logPaymentAudit($pdo, $user['id'], 'PAYMENT_VERIFIED', 'payment', (int) $payment['id'], [
        'booking_id' => (int) $payment['booking_id'],
        'payment_id' => $paymentId,
        'amount'     => (float) $payment['amount'],
    ]);

    $pdo->commit();
    jsonResponse([
        'success'    => true,
        'message'    => 'Payment verified and confirmed!',
        'payment_id' => $paymentId,
        'booking_id' => (int) $payment['booking_id'],
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Verify payment error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Payment verification failed.'], 500);
}
