<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('GET');
$pdo = getDBConnection();

$id   = isset($_GET['id']) ? (int) $_GET['id'] : 0;
$slug = sanitizeText($_GET['slug'] ?? '');

if ($id <= 0 && $slug === '') {
    jsonResponse(['success' => false, 'message' => 'Hostel ID or slug is required.'], 422);
}

if ($id > 0) {
    $stmt = $pdo->prepare("
        SELECT h.*, u.full_name AS owner_name, u.phone AS owner_phone, u.email AS owner_email,
            COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.hostel_id = h.id), 4.5) AS avg_rating,
            (SELECT COUNT(*) FROM reviews r WHERE r.hostel_id = h.id) AS review_count
        FROM hostels h
        JOIN users u ON u.id = h.owner_id
        WHERE h.id = ? LIMIT 1
    ");
    $stmt->execute([$id]);
} else {
    $stmt = $pdo->prepare("
        SELECT h.*, u.full_name AS owner_name, u.phone AS owner_phone, u.email AS owner_email,
            COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.hostel_id = h.id), 4.5) AS avg_rating,
            (SELECT COUNT(*) FROM reviews r WHERE r.hostel_id = h.id) AS review_count
        FROM hostels h
        JOIN users u ON u.id = h.owner_id
        WHERE h.slug = ? LIMIT 1
    ");
    $stmt->execute([$slug]);
}

$hostel = $stmt->fetch();
if (!$hostel) {
    jsonResponse(['success' => false, 'message' => 'Hostel not found.'], 404);
}

$authUser = getCurrentUser();
$canManageHostel = $authUser && ((int) $hostel['owner_id'] === (int) $authUser['id'] || isAdminUser($authUser));
if ($hostel['approval_status'] !== 'approved') {
    if (!$canManageHostel) {
        jsonResponse(['success' => false, 'message' => 'Hostel listing is not publicly available.'], 403);
    }
}

$hostelId = (int) $hostel['id'];

$imgStmt = $pdo->prepare('SELECT * FROM hostel_images WHERE hostel_id = ? ORDER BY is_primary DESC, id ASC');
$imgStmt->execute([$hostelId]);
$hostel['images'] = $imgStmt->fetchAll();

$roomSql = "SELECT r.*,
    COALESCE((SELECT ri.image_path FROM room_images ri WHERE ri.room_id = r.id ORDER BY ri.is_primary DESC, ri.id ASC LIMIT 1), '') AS primary_image
    FROM rooms r WHERE r.hostel_id = ? AND r.is_archived = 0";
if (!$canManageHostel) {
    $roomSql .= ' AND r.is_published = 1 AND r.is_available = 1';
}
$roomSql .= ' ORDER BY r.price ASC';
$roomStmt = $pdo->prepare($roomSql);
$roomStmt->execute([$hostelId]);
$hostel['rooms'] = $roomStmt->fetchAll();
$roomImagesStmt = $pdo->prepare('SELECT id, image_path, is_primary FROM room_images WHERE room_id = ? ORDER BY is_primary DESC, id ASC');
foreach ($hostel['rooms'] as &$room) {
    $roomImagesStmt->execute([(int) $room['id']]);
    $room['images'] = $roomImagesStmt->fetchAll();
}
unset($room);

$facStmt = $pdo->prepare('SELECT f.* FROM hostel_facilities hf JOIN facilities f ON f.id = hf.facility_id WHERE hf.hostel_id = ?');
$facStmt->execute([$hostelId]);
$hostel['facilities'] = $facStmt->fetchAll();

$revStmt = $pdo->prepare('SELECT r.*, u.full_name, u.profile_image FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.hostel_id = ? ORDER BY r.created_at DESC');
$revStmt->execute([$hostelId]);
$hostel['reviews'] = $revStmt->fetchAll();

$simStmt = $pdo->prepare("
    SELECT h.id, h.hostel_name, h.slug, h.city, h.locality, h.monthly_rent, h.gender_type,
        COALESCE((SELECT image_path FROM hostel_images hi WHERE hi.hostel_id = h.id ORDER BY hi.is_primary DESC, hi.id ASC LIMIT 1), '') AS primary_image,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.hostel_id = h.id), 4.5) AS avg_rating
    FROM hostels h
    WHERE h.approval_status = 'approved' AND h.id != ? AND h.city = ?
    LIMIT 4
");
$simStmt->execute([$hostelId, $hostel['city']]);
$similar = $simStmt->fetchAll();

$isFavorite = false;
if ($authUser) {
    $favStmt = $pdo->prepare('SELECT id FROM favorites WHERE user_id = ? AND hostel_id = ? LIMIT 1');
    $favStmt->execute([$authUser['id'], $hostelId]);
    $isFavorite = (bool) $favStmt->fetch();
}

jsonResponse([
    'success'     => true,
    'hostel'      => $hostel,
    'similar'     => $similar,
    'is_favorite' => $isFavorite,
]);
