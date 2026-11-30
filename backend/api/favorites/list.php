<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('GET');
$user = requireAuth();

$pdo = getDBConnection();
$stmt = $pdo->prepare("
    SELECT h.*, f.created_at AS saved_at,
        COALESCE((SELECT image_path FROM hostel_images hi WHERE hi.hostel_id = h.id ORDER BY hi.is_primary DESC, hi.id ASC LIMIT 1), '') AS primary_image,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.hostel_id = h.id), 4.5) AS avg_rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.hostel_id = h.id) AS review_count,
        COALESCE((SELECT SUM(rm.available_beds) FROM rooms rm WHERE rm.hostel_id = h.id AND rm.is_published = 1 AND rm.is_available = 1 AND rm.is_archived = 0), 0) AS total_available_beds
    FROM favorites f
    JOIN hostels h ON h.id = f.hostel_id
    WHERE f.user_id = ?
    ORDER BY f.created_at DESC
");
$stmt->execute([$user['id']]);

jsonResponse(['success' => true, 'favorites' => $stmt->fetchAll()]);
