<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';

requireMethod('GET');
header('Cache-Control: public, max-age=30, stale-while-revalidate=60');
$pdo = getDBConnection();

$featured = isset($_GET['featured']) ? (int) $_GET['featured'] : null;
$city     = sanitizeText($_GET['city'] ?? '');
$limit    = isset($_GET['limit']) ? min(50, max(1, (int) $_GET['limit'])) : 20;
$includeUnavailable = isset($_GET['include_unavailable']) && $_GET['include_unavailable'] === '1';

$where = ["h.approval_status = 'approved'"];
$params = [];

if (!$includeUnavailable) {
    $where[] = "h.availability = 1 AND EXISTS (
        SELECT 1 FROM rooms rm
        WHERE rm.hostel_id = h.id AND rm.is_published = 1 AND rm.is_available = 1 AND rm.is_archived = 0 AND rm.available_beds > 0
    )";
}

if ($featured === 1) {
    $where[] = 'h.is_featured = 1';
}
if ($city !== '') {
    $where[] = 'h.city = ?';
    $params[] = $city;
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
    ORDER BY h.is_featured DESC, h.created_at DESC
    LIMIT :lim
";

$stmt = $pdo->prepare($sql);
foreach ($params as $i => $val) {
    $stmt->bindValue($i + 1, $val);
}
$stmt->bindValue(':lim', $limit, PDO::PARAM_INT);
$stmt->execute();
$hostels = $stmt->fetchAll();

foreach ($hostels as &$hostel) {
    $hostel['facilities'] = $hostel['facilities_csv'] ? explode(',', $hostel['facilities_csv']) : [];
    unset($hostel['facilities_csv']);
}

$citiesStmt = $pdo->query('SELECT * FROM cities ORDER BY id ASC');
$facilitiesStmt = $pdo->query('SELECT * FROM facilities ORDER BY id ASC');

jsonResponse([
    'success'    => true,
    'hostels'    => $hostels,
    'cities'     => $citiesStmt->fetchAll(),
    'facilities' => $facilitiesStmt->fetchAll(),
]);
