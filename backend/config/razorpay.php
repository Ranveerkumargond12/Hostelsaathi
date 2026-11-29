<?php
/**
 * Razorpay Configuration, HMAC Verification & Commission Helpers
 * Credentials are read strictly from environment variables.
 */

function getRazorpayConfig(): array
{
    return [
        'key_id'         => trim((string) (getenv('RAZORPAY_KEY_ID') ?: '')),
        'key_secret'     => trim((string) (getenv('RAZORPAY_KEY_SECRET') ?: '')),
        'webhook_secret' => trim((string) (getenv('RAZORPAY_WEBHOOK_SECRET') ?: '')),
    ];
}

function getCommissionPercentage(PDO $pdo): float
{
    $stmt = $pdo->prepare("SELECT setting_value FROM platform_settings WHERE setting_key = 'commission_percentage' LIMIT 1");
    $stmt->execute();
    $val = $stmt->fetchColumn();
    if ($val === false) {
        return 10.00;
    }
    $pct = (float) $val;
    return max(0.0, min(100.0, round($pct, 2)));
}

function logPaymentAudit(PDO $pdo, ?int $actorUserId, string $action, string $entityType, ?int $entityId, array $details = []): void
{
    $stmt = $pdo->prepare("
        INSERT INTO payment_audit_logs (actor_user_id, action, entity_type, entity_id, details)
        VALUES (?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $actorUserId,
        $action,
        $entityType,
        $entityId,
        !empty($details) ? json_encode($details, JSON_UNESCAPED_UNICODE) : null,
    ]);
}

function isDemoPaymentMode(?string $keyId = null): bool
{
    $flag = strtolower(trim((string) (getenv('PAYMENT_DEMO_MODE') ?: '')));
    if ($flag === 'true' || $flag === '1') {
        return true;
    }
    $key = $keyId !== null ? $keyId : trim((string) (getenv('RAZORPAY_KEY_ID') ?: ''));
    return $key === ''
        || str_starts_with($key, 'rzp_test_sandbox_')
        || str_contains($key, 'REPLACE');
}

function createRazorpayOrder(float $amountInr, string $receipt, array $notes = []): array
{
    $cfg = getRazorpayConfig();
    $amountPaise = (int) round($amountInr * 100);
    if ($amountPaise < 100) {
        throw new RuntimeException('Minimum payable amount is ₹1.00.');
    }

    // Demo / sandbox test mode when no live/test Razorpay credentials are configured
    if (isDemoPaymentMode($cfg['key_id'])) {
        return [
            'id'       => 'order_test_' . bin2hex(random_bytes(8)),
            'entity'   => 'order',
            'amount'   => $amountPaise,
            'currency' => 'INR',
            'receipt'  => $receipt,
            'status'   => 'created',
            'sandbox'  => true,
        ];
    }

    if ($cfg['key_secret'] === '') {
        throw new RuntimeException('Razorpay credentials are not configured on the server.');
    }

    $payload = json_encode([
        'amount'   => $amountPaise,
        'currency' => 'INR',
        'receipt'  => $receipt,
        'notes'    => $notes,
    ]);

    $ch = curl_init('https://api.razorpay.com/v1/orders');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_USERPWD        => $cfg['key_id'] . ':' . $cfg['key_secret'],
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_TIMEOUT        => 15,
    ]);

    $response = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr  = curl_error($ch);
    curl_close($ch);

    if ($response === false || $httpCode < 200 || $httpCode >= 300) {
        error_log("Razorpay order creation failed ($httpCode): $curlErr $response");
        throw new RuntimeException('Unable to create Razorpay payment order.');
    }

    $decoded = json_decode($response, true);
    if (!is_array($decoded) || empty($decoded['id'])) {
        throw new RuntimeException('Invalid response from Razorpay Orders API.');
    }
    return $decoded;
}

function verifyRazorpayPaymentSignature(string $orderId, string $paymentId, string $signature): bool
{
    $cfg = getRazorpayConfig();
    if ($cfg['key_secret'] === '' || $orderId === '' || $paymentId === '' || $signature === '') {
        return false;
    }
    $expected = hash_hmac('sha256', $orderId . '|' . $paymentId, $cfg['key_secret']);
    return hash_equals($expected, $signature);
}

function verifyRazorpayWebhookSignature(string $rawBody, string $signature): bool
{
    $cfg = getRazorpayConfig();
    if ($cfg['webhook_secret'] === '' || $rawBody === '' || $signature === '') {
        return false;
    }
    $expected = hash_hmac('sha256', $rawBody, $cfg['webhook_secret']);
    return hash_equals($expected, $signature);
}

/**
 * Records or updates commission transaction once payment is verified.
 * Marks payout_status = 'eligible' only if booking is approved (or remains 'pending' until approved).
 */
function upsertCommissionForPayment(PDO $pdo, array $paymentRow): void
{
    $stmt = $pdo->prepare("
        SELECT b.id AS booking_id, b.booking_status, h.owner_id
        FROM bookings b
        JOIN hostels h ON h.id = b.hostel_id
        WHERE b.id = ?
        LIMIT 1
    ");
    $stmt->execute([(int) $paymentRow['booking_id']]);
    $bk = $stmt->fetch();
    if (!$bk) {
        return;
    }

    $pct        = getCommissionPercentage($pdo);
    $gross      = round((float) $paymentRow['amount'], 2);
    $commission = round($gross * ($pct / 100), 2);
    $earning    = round($gross - $commission, 2);
    $payoutStatus = ($bk['booking_status'] === 'approved') ? 'eligible' : 'pending';

    $ins = $pdo->prepare("
        INSERT INTO commission_transactions
            (booking_id, payment_id, owner_id, gross_amount, platform_commission, owner_earning, commission_percentage, payout_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            payment_id = VALUES(payment_id),
            payout_status = IF(payout_status = 'paid', 'paid', VALUES(payout_status))
    ");
    $ins->execute([
        (int) $bk['booking_id'],
        (int) $paymentRow['id'],
        (int) $bk['owner_id'],
        $gross,
        $commission,
        $earning,
        $pct,
        $payoutStatus,
    ]);
}
