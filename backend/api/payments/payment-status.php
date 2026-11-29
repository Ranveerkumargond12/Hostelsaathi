<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('GET');
$user = requireAuth();
$pdo  = getDBConnection();

$bookingId = isset($_GET['booking_id']) ? (int) $_GET['booking_id'] : 0;

if ($bookingId > 0) {
    $stmt = $pdo->prepare("
        SELECT p.*, b.booking_status, b.payment_status AS booking_payment_status, b.check_in, b.check_out,
               b.number_of_beds, b.total_amount, h.hostel_name, h.city, h.locality, h.owner_id, r.room_type
        FROM bookings b
        JOIN hostels h ON h.id = b.hostel_id
        JOIN rooms r ON r.id = b.room_id
        LEFT JOIN payments p ON p.booking_id = b.id
        WHERE b.id = ?
        ORDER BY p.id DESC
        LIMIT 1
    ");
    $stmt->execute([$bookingId]);
    $row = $stmt->fetch();

    if (!$row) {
        jsonResponse(['success' => false, 'message' => 'Booking not found.'], 404);
    }
    $canView = ($user['role'] === 'admin')
        || ((int) ($row['user_id'] ?? 0) === $user['id'])
        || ((int) $row['owner_id'] === $user['id']);
    if (!$canView) {
        // Check booking user_id directly if no payment row yet
        $bChk = $pdo->prepare('SELECT user_id FROM bookings WHERE id = ? LIMIT 1');
        $bChk->execute([$bookingId]);
        $bOwner = $bChk->fetchColumn();
        if ((int) $bOwner !== $user['id']) {
            jsonResponse(['success' => false, 'message' => 'Unauthorized.'], 403);
        }
    }

    jsonResponse(['success' => true, 'payment' => $row]);
}

// Logged-in user's full payment history
$stmt = $pdo->prepare("
    SELECT p.*, b.check_in, b.check_out, b.number_of_beds, b.booking_status,
           h.hostel_name, h.city, h.locality, r.room_type
    FROM payments p
    JOIN bookings b ON b.id = p.booking_id
    JOIN hostels h ON h.id = b.hostel_id
    JOIN rooms r ON r.id = b.room_id
    WHERE p.user_id = ?
    ORDER BY p.created_at DESC
");
$stmt->execute([$user['id']]);

jsonResponse(['success' => true, 'payments' => $stmt->fetchAll()]);
