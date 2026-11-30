<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('GET');
$user = requireAuth();
$scope = sanitizeText($_GET['scope'] ?? 'user');

$pdo = getDBConnection();

if ($scope === 'owner') {
    if ($user['role'] !== 'owner' && !isAdminUser($user)) {
        jsonResponse(['success' => false, 'message' => 'Owner access is required to view incoming booking requests.'], 403);
    }
    $sql = "
        SELECT b.*, h.hostel_name, h.city, h.locality, r.room_type, r.price,
               u.full_name AS student_name, u.email AS student_email, u.phone AS student_phone
        FROM bookings b
        JOIN hostels h ON h.id = b.hostel_id
        JOIN rooms r ON r.id = b.room_id
        JOIN users u ON u.id = b.user_id
        WHERE h.owner_id = ?
        ORDER BY b.created_at DESC
    ";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$user['id']]);
} elseif ($scope === 'admin') {
    if (!isAdminUser($user)) {
        jsonResponse(['success' => false, 'message' => 'Admin access is required to view all bookings.'], 403);
    }
    $sql = "
        SELECT b.*, h.hostel_name, h.city, h.locality, r.room_type, r.price,
               u.full_name AS student_name, u.email AS student_email, u.phone AS student_phone
        FROM bookings b
        JOIN hostels h ON h.id = b.hostel_id
        JOIN rooms r ON r.id = b.room_id
        JOIN users u ON u.id = b.user_id
        ORDER BY b.created_at DESC
    ";
    $stmt = $pdo->query($sql);
} elseif ($scope === 'user') {
    // The user scope is always limited to the signed-in account. Owners and
    // admins can use this personal view without gaining access to other users' bookings.
    $sql = "
        SELECT b.*, h.hostel_name, h.slug, h.city, h.locality, h.contact_phone AS owner_phone,
               r.room_type, r.price,
               COALESCE((SELECT image_path FROM hostel_images hi WHERE hi.hostel_id = h.id ORDER BY hi.is_primary DESC, hi.id ASC LIMIT 1), '') AS hostel_image
        FROM bookings b
        JOIN hostels h ON h.id = b.hostel_id
        JOIN rooms r ON r.id = b.room_id
        WHERE b.user_id = ?
        ORDER BY b.created_at DESC
    ";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$user['id']]);
} else {
    jsonResponse(['success' => false, 'message' => 'Invalid booking scope.'], 422);
}

jsonResponse(['success' => true, 'bookings' => $stmt->fetchAll()]);
