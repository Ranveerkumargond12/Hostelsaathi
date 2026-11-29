<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/razorpay.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/admin.php';

requireMethod('POST');
$admin = requireAdmin();
verifyCsrfToken();

$data      = getJsonInput();
$ownerId   = (int) ($data['owner_id'] ?? 0);
$reference = sanitizeText($data['payout_reference'] ?? '');
$notes     = sanitizeText($data['notes'] ?? '');

if ($ownerId <= 0 || strlen($reference) < 3) {
    jsonResponse(['success' => false, 'message' => 'Valid owner_id and payout_reference (min 3 chars) are required.'], 422);
}

$pdo = getDBConnection();
$pdo->beginTransaction();

try {
    $dup = $pdo->prepare('SELECT id FROM owner_payouts WHERE payout_reference = ? LIMIT 1');
    $dup->execute([$reference]);
    if ($dup->fetch()) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Payout reference already exists.'], 409);
    }

    $stmt = $pdo->prepare("
        SELECT id, owner_earning
        FROM commission_transactions
        WHERE owner_id = ? AND payout_status = 'eligible'
        FOR UPDATE
    ");
    $stmt->execute([$ownerId]);
    $rows = $stmt->fetchAll();

    if (empty($rows)) {
        $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'No eligible payout balance for this owner.'], 409);
    }

    $totalAmount = 0.0;
    $txIds = [];
    foreach ($rows as $r) {
        $totalAmount += (float) $r['owner_earning'];
        $txIds[] = (int) $r['id'];
    }
    $totalAmount = round($totalAmount, 2);

    $ins = $pdo->prepare("
        INSERT INTO owner_payouts (owner_id, processed_by, amount, payout_reference, payout_status, notes, paid_at)
        VALUES (?, ?, ?, ?, 'completed', ?, NOW())
    ");
    $ins->execute([$ownerId, $admin['id'], $totalAmount, $reference, $notes]);
    $payoutId = (int) $pdo->lastInsertId();

    $placeholders = implode(',', array_fill(0, count($txIds), '?'));
    $upd = $pdo->prepare("UPDATE commission_transactions SET payout_status = 'paid', payout_id = ? WHERE id IN ($placeholders)");
    $upd->execute(array_merge([$payoutId], $txIds));

    createNotification(
        $pdo,
        $ownerId,
        'Payout Processed',
        "A payout of ₹" . number_format($totalAmount, 2) . " has been transferred (Ref: $reference).",
        [
            'type'       => 'payout_processed',
            'action_url' => '/owner',
            'channels'   => ['in_app', 'push', 'email'],
        ]
    );
    logPaymentAudit($pdo, $admin['id'], 'OWNER_PAYOUT_PROCESSED', 'payout', $payoutId, [
        'owner_id'         => $ownerId,
        'amount'           => $totalAmount,
        'payout_reference' => $reference,
        'tx_count'         => count($txIds),
    ]);

    $pdo->commit();
    jsonResponse([
        'success'   => true,
        'message'   => "Payout of ₹" . number_format($totalAmount, 2) . " recorded (Ref: $reference).",
        'payout_id' => $payoutId,
        'amount'    => $totalAmount,
    ], 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Process payout error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Failed to process payout.'], 500);
}
