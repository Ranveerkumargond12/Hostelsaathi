<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/admin.php';

requireAdmin();
$pdo = getDBConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $cities = $pdo->query('SELECT * FROM cities ORDER BY id ASC')->fetchAll();
    $facilities = $pdo->query('SELECT * FROM facilities ORDER BY id ASC')->fetchAll();
    $reviews = $pdo->query('SELECT r.*, u.full_name, h.hostel_name FROM reviews r JOIN users u ON u.id = r.user_id JOIN hostels h ON h.id = r.hostel_id ORDER BY r.created_at DESC')->fetchAll();
    jsonResponse([
        'success'    => true,
        'cities'     => $cities,
        'facilities' => $facilities,
        'reviews'    => $reviews,
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifyCsrfToken();
    $data = getJsonInput();
    $type = sanitizeText($data['type'] ?? '');

    if ($type === 'add_city') {
        $city = sanitizeText($data['city_name'] ?? '');
        $state = sanitizeText($data['state_name'] ?? '');
        if ($city && $state) {
            $pdo->prepare('INSERT IGNORE INTO cities (city_name, state_name) VALUES (?, ?)')->execute([$city, $state]);
            jsonResponse(['success' => true, 'message' => 'City added.']);
        }
    } elseif ($type === 'add_facility') {
        $name = sanitizeText($data['facility_name'] ?? '');
        if ($name) {
            $pdo->prepare('INSERT IGNORE INTO facilities (facility_name, icon_key) VALUES (?, ?)')->execute([$name, 'check']);
            jsonResponse(['success' => true, 'message' => 'Facility added.']);
        }
    } elseif ($type === 'delete_review') {
        $rid = (int) ($data['id'] ?? 0);
        if ($rid > 0) {
            $pdo->prepare('DELETE FROM reviews WHERE id = ?')->execute([$rid]);
            jsonResponse(['success' => true, 'message' => 'Review deleted.']);
        }
    }
    jsonResponse(['success' => false, 'message' => 'Invalid operation.'], 422);
}
