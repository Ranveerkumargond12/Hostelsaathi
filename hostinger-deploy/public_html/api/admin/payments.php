<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/razorpay.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/admin.php';

$admin = requireAdmin();
$pdo   = getDBConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stats = [
        'total_payments'             => (int) $pdo->query('SELECT COUNT(*) FROM payments')->fetchColumn(),
        'successful_payments'        => (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE payment_status = 'paid'")->fetchColumn(),
        'failed_payments'            => (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE payment_status = 'failed'")->fetchColumn(),
        'refunds_count'              => (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE payment_status = 'refunded'")->fetchColumn(),
        'total_refunded_amount'      => (float) $pdo->query("SELECT COALESCE(SUM(refund_amount), 0) FROM payments WHERE payment_status = 'refunded'")->fetchColumn(),
        'total_platform_commission'  => (float) $pdo->query("SELECT COALESCE(SUM(platform_commission), 0) FROM commission_transactions WHERE payout_status != 'reversed'")->fetchColumn(),
        'owner_payable_balance'      => (float) $pdo->query("SELECT COALESCE(SUM(owner_earning), 0) FROM commission_transactions WHERE payout_status = 'eligible'")->fetchColumn(),
        'pending_payouts'            => (float) $pdo->query("SELECT COALESCE(SUM(owner_earning), 0) FROM commission_transactions WHERE payout_status IN ('pending', 'eligible')")->fetchColumn(),
        'completed_payouts'          => (float) $pdo->query("SELECT COALESCE(SUM(amount), 0) FROM owner_payouts WHERE payout_status = 'completed'")->fetchColumn(),
        'commission_percentage'      => getCommissionPercentage($pdo),
    ];

    $payments = $pdo->query("
        SELECT p.*, b.booking_status, b.check_in, h.hostel_name, h.city,
               u.full_name AS student_name, u.email AS student_email
        FROM payments p
        JOIN bookings b ON b.id = p.booking_id
        JOIN hostels h ON h.id = b.hostel_id
        JOIN users u ON u.id = p.user_id
        ORDER BY p.created_at DESC
    ")->fetchAll();

    $ownerBalances = $pdo->query("
        SELECT u.id AS owner_id, u.full_name AS owner_name, u.email AS owner_email,
               COALESCE(SUM(CASE WHEN ct.payout_status = 'eligible' THEN ct.owner_earning ELSE 0 END), 0) AS eligible_balance,
               COALESCE(SUM(CASE WHEN ct.payout_status = 'pending' THEN ct.owner_earning ELSE 0 END), 0) AS pending_approval_balance,
               COALESCE(SUM(CASE WHEN ct.payout_status = 'paid' THEN ct.owner_earning ELSE 0 END), 0) AS paid_total
        FROM users u
        JOIN commission_transactions ct ON ct.owner_id = u.id
        GROUP BY u.id, u.full_name, u.email
        ORDER BY eligible_balance DESC
    ")->fetchAll();

    $payouts = $pdo->query("
        SELECT op.*, u.full_name AS owner_name, a.full_name AS processed_by_name
        FROM owner_payouts op
        JOIN users u ON u.id = op.owner_id
        LEFT JOIN users a ON a.id = op.processed_by
        ORDER BY op.created_at DESC
    ")->fetchAll();

    jsonResponse([
        'success'        => true,
        'stats'          => $stats,
        'payments'       => $payments,
        'owner_balances' => $ownerBalances,
        'payouts'        => $payouts,
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifyCsrfToken();
    $data   = getJsonInput();
    $action = sanitizeText($data['action'] ?? '');

    if ($action === 'update_commission') {
        $pct = round((float) ($data['commission_percentage'] ?? -1), 2);
        if ($pct < 0 || $pct > 50) {
            jsonResponse(['success' => false, 'message' => 'Commission percentage must be between 0 and 50.'], 422);
        }
        $stmt = $pdo->prepare("
            INSERT INTO platform_settings (setting_key, setting_value, updated_by)
            VALUES ('commission_percentage', ?, ?)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)
        ");
        $stmt->execute([number_format($pct, 2, '.', ''), $admin['id']]);
        logPaymentAudit($pdo, $admin['id'], 'COMMISSION_UPDATED', 'settings', null, ['commission_percentage' => $pct]);
        jsonResponse(['success' => true, 'message' => "Platform commission updated to {$pct}%."]);
    }

    if ($action === 'refund') {
        $paymentId = (int) ($data['payment_id'] ?? 0);
        $refundAmt = isset($data['refund_amount']) && $data['refund_amount'] !== '' ? round((float) $data['refund_amount'], 2) : null;
        $refundRef = sanitizeText($data['refund_id'] ?? ('rfnd_manual_' . bin2hex(random_bytes(5))));

        if ($paymentId <= 0) {
            jsonResponse(['success' => false, 'message' => 'Valid payment_id is required.'], 422);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("
                SELECT p.*, b.booking_status, b.user_id AS student_id, h.hostel_name
                FROM payments p
                JOIN bookings b ON b.id = p.booking_id
                JOIN hostels h ON h.id = b.hostel_id
                WHERE p.id = ?
                FOR UPDATE
            ");
            $stmt->execute([$paymentId]);
            $p = $stmt->fetch();

            if (!$p) {
                $pdo->rollBack();
                jsonResponse(['success' => false, 'message' => 'Payment not found.'], 404);
            }
            if ($p['payment_status'] === 'refunded') {
                $pdo->rollBack();
                jsonResponse(['success' => false, 'message' => 'Refund already processed for this payment.'], 409);
            }
            if ($p['payment_status'] !== 'paid') {
                $pdo->rollBack();
                jsonResponse(['success' => false, 'message' => 'Only paid transactions can be refunded.'], 409);
            }

            $gross = (float) $p['amount'];
            $finalRefund = ($refundAmt !== null && $refundAmt > 0 && $refundAmt <= $gross) ? $refundAmt : $gross;
            $bookingPayStatus = ($finalRefund < $gross) ? 'partial_refund' : 'refunded';

            $pdo->prepare("
                UPDATE payments
                SET payment_status = 'refunded', refund_id = ?, refund_amount = ?, refunded_at = NOW()
                WHERE id = ?
            ")->execute([$refundRef, $finalRefund, $paymentId]);

            $pdo->prepare('UPDATE bookings SET payment_status = ? WHERE id = ?')
                ->execute([$bookingPayStatus, (int) $p['booking_id']]);

            $pdo->prepare("UPDATE commission_transactions SET payout_status = 'reversed' WHERE booking_id = ? AND payout_status != 'paid'")
                ->execute([(int) $p['booking_id']]);

            $refundFmt = number_format($finalRefund, 2);
            createNotification(
                $pdo,
                (int) $p['student_id'],
                'Refund Processed',
                "A refund of ₹{$refundFmt} (Ref: $refundRef) has been processed for {$p['hostel_name']}.",
                [
                    'type'           => 'refund_completed',
                    'booking_id'     => (int) $p['booking_id'],
                    'payment_id'     => $paymentId,
                    'action_url'     => '/my-bookings',
                    'dedup_key'      => 'refund_ok_' . $paymentId,
                    'channels'       => ['in_app', 'push', 'email'],
                    'email_template' => 'refund_update',
                    'email_vars'     => ['hostel_name' => $p['hostel_name'], 'booking_id' => (string) $p['booking_id'], 'amount' => $refundFmt],
                ]
            );
            logPaymentAudit($pdo, $admin['id'], 'REFUND_PROCESSED', 'payment', $paymentId, [
                'refund_id' => $refundRef,
                'amount'    => $finalRefund,
            ]);

            $pdo->commit();
            jsonResponse(['success' => true, 'message' => "Refund of ₹" . number_format($finalRefund, 2) . " recorded.", 'refund_id' => $refundRef]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            error_log('Refund error: ' . $e->getMessage());
            jsonResponse(['success' => false, 'message' => 'Failed to process refund.'], 500);
        }
    }
}

jsonResponse(['success' => false, 'message' => 'Unsupported request.'], 405);
