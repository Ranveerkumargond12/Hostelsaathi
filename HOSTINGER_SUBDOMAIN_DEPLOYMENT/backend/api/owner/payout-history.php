<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('GET');
$user    = requireOwnerOrAdmin();
$ownerId = $user['id'];
$pdo     = getDBConnection();

$stmt = $pdo->prepare("
    SELECT op.*, u.full_name AS processed_by_name
    FROM owner_payouts op
    LEFT JOIN users u ON u.id = op.processed_by
    WHERE op.owner_id = ?
    ORDER BY op.created_at DESC
");
$stmt->execute([$ownerId]);

jsonResponse([
    'success' => true,
    'payouts' => $stmt->fetchAll(),
]);
