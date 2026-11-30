<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';

requireMethod('GET');
header('Cache-Control: public, max-age=30, stale-while-revalidate=60');
$pdo = getDBConnection();

$q             = sanitizeText($_GET['q'] ?? '');
$city          = sanitizeText($_GET['city'] ?? '');
$locality      = sanitizeText($_GET['locality'] ?? '');
$gender        = sanitizeText($_GET['gender'] ?? '');
$roomType      = sanitizeText($_GET['room_type'] ?? '');
$minPrice      = isset($_GET['min_price']) && $_GET['min_price'] !== '' ? (float) $_GET['min_price'] : null;
$maxPrice      = isset($_GET['max_price']) && $_GET['max_price'] !== '' ? (float) $_GET['max_price'] : null;
$minRating     = isset($_GET['min_rating']) && $_GET['min_rating'] !== '' ? (float) $_GET['min_rating'] : null;
$availableOnly = isset($_GET['available_only']) && $_GET['available_only'] === '1';
$includeUnavailable = isset($_GET['include_unavailable']) && $_GET['include_unavailable'] === '1';
$facilitiesRaw = sanitizeText($_GET['facilities'] ?? '');
$sort          = sanitizeText($_GET['sort'] ?? 'recent');
$page          = max(1, (int) ($_GET['page'] ?? 1));
$limit         = min(50, max(1, (int) ($_GET['limit'] ?? 50)));
$offset        = ($page - 1) * $limit;

$where = ["h.approval_status = 'approved'"];
$params = [];

if ($q !== '') {
    $like = '%' . $q . '%';
    $where[] = '(h.hostel_name LIKE ? OR h.city LIKE ? OR h.locality LIKE ? OR h.nearby_college LIKE ? OR h.description LIKE ?)';
    array_push($params, $like, $like, $like, $like, $like);
}
if ($city !== '') {
    $where[] = 'LOWER(h.city) = LOWER(?)';
    $params[] = $city;
}
if ($locality !== '') {
    $where[] = 'h.locality LIKE ?';
    $params[] = '%' . $locality . '%';
}
if (in_array($gender, ['boys', 'girls', 'co-living'], true)) {
    $where[] = 'h.gender_type = ?';
    $params[] = $gender;
}
if ($minPrice !== null) {
    $where[] = 'h.monthly_rent >= ?';
    $params[] = $minPrice;
}
if ($maxPrice !== null) {
    $where[] = 'h.monthly_rent <= ?';
    $params[] = $maxPrice;
}
if ($roomType !== '') {
    $where[] = 'EXISTS (SELECT 1 FROM rooms rm WHERE rm.hostel_id = h.id AND rm.is_published = 1 AND rm.is_available = 1 AND rm.is_archived = 0 AND rm.room_type = ?)';
    $params[] = $roomType;
}
if ($availableOnly || !$includeUnavailable) {
    $where[] = 'h.availability = 1 AND EXISTS (SELECT 1 FROM rooms rm WHERE rm.hostel_id = h.id AND rm.is_published = 1 AND rm.is_available = 1 AND rm.is_archived = 0 AND rm.available_beds > 0)';
}
if ($facilitiesRaw !== '') {
    $facList = array_filter(array_map('trim', explode(',', $facilitiesRaw)));
    foreach ($facList as $facName) {
        $where[] = 'EXISTS (SELECT 1 FROM hostel_facilities hf JOIN facilities f ON f.id = hf.facility_id WHERE hf.hostel_id = h.id AND LOWER(f.facility_name) = LOWER(?))';
        $params[] = $facName;
    }
}

$havingClause = '';
$havingParams = [];
if ($minRating !== null && $minRating > 0) {
    $havingClause = 'HAVING avg_rating >= ?';
    $havingParams[] = (float) $minRating;
}

$orderBy = 'h.created_at DESC';
switch ($sort) {
    case 'price_asc':
        $orderBy = 'h.monthly_rent ASC';
        break;
    case 'price_desc':
        $orderBy = 'h.monthly_rent DESC';
        break;
    case 'rating':
        $orderBy = 'avg_rating DESC, review_count DESC';
        break;
    default:
        $orderBy = 'h.is_featured DESC, h.created_at DESC';
}

$sql = "
    SELECT h.*,
        COALESCE((SELECT image_path FROM hostel_images hi WHERE hi.hostel_id = h.id ORDER BY hi.is_primary DESC, hi.id ASC LIMIT 1), '') AS primary_image,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.hostel_id = h.id), 4.5) AS avg_rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.hostel_id = h.id) AS review_count,
        COALESCE((SELECT SUM(rm.available_beds) FROM rooms rm WHERE rm.hostel_id = h.id AND rm.is_published = 1 AND rm.is_available = 1 AND rm.is_archived = 0), 0) AS total_available_beds,
        (SELECT GROUP_CONCAT(f.facility_name SEPARATOR ',')
         FROM hostel_facilities hf
         JOIN facilities f ON f.id = hf.facility_id
         WHERE hf.hostel_id = h.id) AS facilities_csv
    FROM hostels h
    WHERE " . implode(' AND ', $where) . "
    $havingClause
    ORDER BY $orderBy
    LIMIT $limit OFFSET $offset
";

$allParams = array_merge($params, $havingParams);
$stmt = $pdo->prepare($sql);
$stmt->execute($allParams);
$hostels = $stmt->fetchAll();

foreach ($hostels as &$hostel) {
    $hostel['facilities'] = $hostel['facilities_csv'] ? explode(',', $hostel['facilities_csv']) : [];
    unset($hostel['facilities_csv']);
}

jsonResponse([
    'success' => true,
    'count'   => count($hostels),
    'hostels' => $hostels,
]);
