<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/razorpay.php';
require_once __DIR__ . '/../../utils/response.php';

requireMethod('POST');

$rawBody   = file_get_contents('php://input') ?: '';
$signature = $_SERVER['HTTP_X_RAZORPAY_SIGNATURE'] ?? '';

if (!verifyRazorpayWebhookSignature($rawBody, $signature)) {
    jsonResponse(['success' => false, 'message' => 'Invalid webhook signature.'], 400);
}

$payload = json_decode($rawBody, true);
if (!is_array($payload) || empty($payload['event'])) {
    jsonResponse(['success' => false, 'message' => 'Invalid webhook payload.'], 422);
}

$eventType = sanitizeText($payload['event']);
$eventId   = sanitizeText($_SERVER['HTTP_X_RAZORPAY_EVENT_ID'] ?? ($payload['id'] ?? ''));
if ($eventId === '') {
    $eventId = hash('sha256', $rawBody);
}
$payloadHash = hash('sha256', $rawBody);

$pdo = getDBConnection();
$pdo->beginTransaction();

try {
    // Idempotency check
    $chk = $pdo->prepare('SELECT id FROM webhook_events WHERE event_id = ? LIMIT 1 FOR UPDATE');
    $chk->execute([$eventId]);
    if ($chk->fetch()) {
        $pdo->commit();
        jsonResponse(['success' => true, 'duplicate' => true, 'message' => 'Event already processed.']);
    }

    $paymentEntity = $payload['payload']['payment']['entity'] ?? [];
    $orderId       = sanitizeText($paymentEntity['order_id'] ?? ($payload['payload']['order']['entity']['id'] ?? ''));
    $rzpPaymentId  = sanitizeText($paymentEntity['id'] ?? '');
    $method        = sanitizeText($paymentEntity['method'] ?? 'razorpay');
    $statusResult  = 'ignored';

    if ($orderId !== '') {
        $pStmt = $pdo->prepare('SELECT * FROM payments WHERE razorpay_order_id = ? LIMIT 1 FOR UPDATE');
        $pStmt->execute([$orderId]);
        $payment = $pStmt->fetch();

        if ($payment) {
            if (in_array($eventType, ['payment.captured', 'order.paid'], true)) {
                $pdo->prepare("
                    UPDATE payments
                    SET razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id),
                        payment_status = 'paid',
                        payment_method = ?,
                        signature_verified = 1,
                        failure_reason = NULL
                    WHERE id = ?
                ")->execute([$rzpPaymentId, $method, (int) $payment['id']]);

                $pdo->prepare("UPDATE bookings SET payment_status = 'paid' WHERE id = ?")
                    ->execute([(int) $payment['booking_id']]);

                upsertCommissionForPayment($pdo, $payment);
                createNotification(
                    $pdo,
                    (int) $payment['user_id'],
                    'Payment Successful',
                    "Your payment of ₹" . number_format((float) $payment['amount'], 2) . " (Booking #{$payment['booking_id']}) is confirmed.",
                    [
                        'type'       => 'payment_success',
                        'booking_id' => (int) $payment['booking_id'],
                        'payment_id' => (int) $payment['id'],
                        'action_url' => '/my-bookings',
                        'dedup_key'  => 'pay_ok_' . (int) $payment['id'],
                        'channels'   => ['in_app', 'push'],
                    ]
                );
                logPaymentAudit($pdo, null, 'WEBHOOK_PAYMENT_CONFIRMED', 'payment', (int) $payment['id'], ['event_id' => $eventId]);
                $statusResult = 'processed';
            } elseif ($eventType === 'payment.failed') {
                if ($payment['payment_status'] !== 'paid') {
                    $errDesc = sanitizeText($paymentEntity['error_description'] ?? 'Payment failed via webhook');
                    $pdo->prepare("UPDATE payments SET payment_status = 'failed', failure_reason = ? WHERE id = ?")
                        ->execute([$errDesc, (int) $payment['id']]);
                    $pdo->prepare("UPDATE bookings SET payment_status = 'failed' WHERE id = ? AND payment_status != 'paid'")
                        ->execute([(int) $payment['booking_id']]);
                    logPaymentAudit($pdo, null, 'WEBHOOK_PAYMENT_FAILED', 'payment', (int) $payment['id'], ['event_id' => $eventId]);
                }
                $statusResult = 'processed';
            } elseif ($eventType === 'refund.processed') {
                $refundEntity = $payload['payload']['refund']['entity'] ?? [];
                $refundId     = sanitizeText($refundEntity['id'] ?? '');
                $refundAmt    = isset($refundEntity['amount']) ? round(((float) $refundEntity['amount']) / 100, 2) : (float) $payment['amount'];
                $pdo->prepare("UPDATE payments SET payment_status = 'refunded', refund_id = ?, refund_amount = ?, refunded_at = NOW() WHERE id = ?")
                    ->execute([$refundId, $refundAmt, (int) $payment['id']]);
                $bStatus = ($refundAmt < (float) $payment['amount']) ? 'partial_refund' : 'refunded';
                $pdo->prepare("UPDATE bookings SET payment_status = ? WHERE id = ?")->execute([$bStatus, (int) $payment['booking_id']]);
                $pdo->prepare("UPDATE commission_transactions SET payout_status = 'reversed' WHERE booking_id = ? AND payout_status != 'paid'")
                    ->execute([(int) $payment['booking_id']]);
                createNotification(
                    $pdo,
                    (int) $payment['user_id'],
                    'Refund Processed',
                    "A refund of ₹" . number_format($refundAmt, 2) . " for Booking #{$payment['booking_id']} has been completed.",
                    [
                        'type'       => 'refund_completed',
                        'booking_id' => (int) $payment['booking_id'],
                        'payment_id' => (int) $payment['id'],
                        'action_url' => '/my-bookings',
                        'dedup_key'  => 'refund_ok_' . (int) $payment['id'],
                        'channels'   => ['in_app', 'push'],
                    ]
                );
                logPaymentAudit($pdo, null, 'WEBHOOK_REFUND_PROCESSED', 'payment', (int) $payment['id'], ['refund_id' => $refundId]);
                $statusResult = 'processed';
            }
        }
    }

    $pdo->prepare('INSERT INTO webhook_events (event_id, event_type, processing_status, payload_hash) VALUES (?, ?, ?, ?)')
        ->execute([$eventId, $eventType, $statusResult, $payloadHash]);

    $pdo->commit();
    jsonResponse(['success' => true, 'status' => $statusResult, 'event_id' => $eventId]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Webhook processing error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Webhook processing failed.'], 500);
}
