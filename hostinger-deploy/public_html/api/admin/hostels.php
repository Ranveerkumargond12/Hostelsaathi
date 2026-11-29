<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/admin.php';

requireMethod('GET');
requireAdmin();
$pdo = getDBConnection();

$sql = "
    SELECT h.*, u.full_name AS owner_name, u.email AS owner_email,
        COALESCE((SELECT image_path FROM hostel_images hi WHERE hi.hostel_id = h.id ORDER BY hi.is_primary DESC, hi.id ASC LIMIT 1), '') AS primary_image,
        (SELECT COUNT(*) FROM rooms rm WHERE rm.hostel_id = h.id) AS room_count
    FROM hostels h
    JOIN users u ON u.id = h.owner_id
    ORDER BY FIELD(h.approval_status, 'pending', 'approved', 'rejected'), h.created_at DESC
";

jsonResponse(['success' => true, 'hostels' => $pdo->query($sql)->fetchAll()]);
