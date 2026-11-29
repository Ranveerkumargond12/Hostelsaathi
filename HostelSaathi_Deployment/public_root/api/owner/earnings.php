<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('GET');
$user    = requireOwnerOrAdmin();
$ownerId = $user['id'];
$pdo     = getDBConnection();

$summaryStmt = $pdo->prepare("
    SELECT
        COUNT(ct.id) AS total_bookings,
        COALESCE(SUM(CASE WHEN ct.payout_status != 'reversed' THEN ct.gross_amount ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN ct.payout_status != 'reversed' THEN ct.platform_commission ELSE 0 END), 0) AS platform_commission,
        COALESCE(SUM(CASE WHEN ct.payout_status != 'reversed' THEN ct.owner_earning ELSE 0 END), 0) AS net_earnings,
        COALESCE(SUM(CASE WHEN ct.payout_status IN ('pending', 'eligible') THEN ct.owner_earning ELSE 0 END), 0) AS pending_payouts,
        COALESCE(SUM(CASE WHEN ct.payout_status = 'eligible' THEN ct.owner_earning ELSE 0 END), 0) AS eligible_payouts,
        COALESCE(SUM(CASE WHEN ct.payout_status = 'paid' THEN ct.owner_earning ELSE 0 END), 0) AS completed_payouts
    FROM commission_transactions ct
    WHERE ct.owner_id = ?
");
$summaryStmt->execute([$ownerId]);
$summary = $summaryStmt->fetch();

$txStmt = $pdo->prepare("
    SELECT ct.*, b.check_in, b.booking_status, h.hostel_name, u.full_name AS student_name, p.razorpay_payment_id
    FROM commission_transactions ct
    JOIN bookings b ON b.id = ct.booking_id
    JOIN hostels h ON h.id = b.hostel_id
    JOIN users u ON u.id = b.user_id
    JOIN payments p ON p.id = ct.payment_id
    WHERE ct.owner_id = ?
    ORDER BY ct.created_at DESC
");
$txStmt->execute([$ownerId]);

jsonResponse([
    'success'      => true,
    'summary'      => $summary,
    'transactions' => $txStmt->fetchAll(),
]);
