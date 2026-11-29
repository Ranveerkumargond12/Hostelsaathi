<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/admin.php';

requireMethod('POST');
requireAdmin();
verifyCsrfToken();

$data = getJsonInput();
$hostelId = (int) ($data['hostel_id'] ?? 0);
$status   = sanitizeText($data['status'] ?? '');

if ($hostelId <= 0 || !in_array($status, ['approved', 'rejected', 'pending'], true)) {
    jsonResponse(['success' => false, 'message' => 'Valid hostel_id and status are required.'], 422);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare('SELECT owner_id, hostel_name FROM hostels WHERE id = ? LIMIT 1');
$stmt->execute([$hostelId]);
$hostel = $stmt->fetch();

if (!$hostel) {
    jsonResponse(['success' => false, 'message' => 'Hostel not found.'], 404);
}

$pdo->prepare('UPDATE hostels SET approval_status = ? WHERE id = ?')->execute([$status, $hostelId]);
createNotification(
    $pdo,
    (int) $hostel['owner_id'],
    'Hostel Listing ' . ucfirst($status),
    "Your hostel '{$hostel['hostel_name']}' has been $status by the HostelSaathi admin team.",
    [
        'type'       => $status === 'approved' ? 'hostel_approved' : ($status === 'rejected' ? 'hostel_rejected' : 'general'),
        'action_url' => '/owner/manage-hostels',
        'channels'   => ['in_app', 'push', 'email'],
    ]
);

jsonResponse(['success' => true, 'message' => "Hostel marked as $status."]);
