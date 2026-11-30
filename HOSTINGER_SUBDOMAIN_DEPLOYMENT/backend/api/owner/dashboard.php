<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/owner.php';

requireMethod('GET');
$user = requireOwnerOrAdmin();
$pdo = getDBConnection();

$ownerId = $user['id'];

$hostelsStmt = $pdo->prepare("
    SELECT h.*,
        COALESCE((SELECT image_path FROM hostel_images hi WHERE hi.hostel_id = h.id ORDER BY hi.is_primary DESC, hi.id ASC LIMIT 1), '') AS primary_image,
        (SELECT COUNT(*) FROM rooms rm WHERE rm.hostel_id = h.id AND rm.is_archived = 0) AS room_count,
        COALESCE((SELECT SUM(rm.available_beds) FROM rooms rm WHERE rm.hostel_id = h.id AND rm.is_available = 1 AND rm.is_archived = 0), 0) AS available_beds
    FROM hostels h
    WHERE h.owner_id = ?
    ORDER BY h.created_at DESC
");
$hostelsStmt->execute([$ownerId]);
$hostels = $hostelsStmt->fetchAll();

$statsStmt = $pdo->prepare("
    SELECT
        (SELECT COUNT(*) FROM hostels WHERE owner_id = ?) AS total_hostels,
        (SELECT COUNT(*) FROM rooms r JOIN hostels h ON h.id = r.hostel_id WHERE h.owner_id = ? AND r.is_archived = 0) AS total_rooms,
        COALESCE((SELECT SUM(r.available_beds) FROM rooms r JOIN hostels h ON h.id = r.hostel_id WHERE h.owner_id = ? AND r.is_available = 1 AND r.is_archived = 0), 0) AS available_beds,
        (SELECT COUNT(*) FROM bookings b JOIN hostels h ON h.id = b.hostel_id WHERE h.owner_id = ? AND b.booking_status = 'pending') AS pending_bookings,
        (SELECT COUNT(*) FROM bookings b JOIN hostels h ON h.id = b.hostel_id WHERE h.owner_id = ? AND b.booking_status = 'approved') AS approved_bookings
");
$statsStmt->execute([$ownerId, $ownerId, $ownerId, $ownerId, $ownerId]);

jsonResponse([
    'success' => true,
    'stats'   => $statsStmt->fetch(),
    'hostels' => $hostels,
]);
