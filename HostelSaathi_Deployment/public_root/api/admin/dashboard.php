<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/admin.php';

requireMethod('GET');
requireAdmin();
$pdo = getDBConnection();

$stats = [
    'total_users'       => (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
    'total_students'    => (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role IN ('student','professional')")->fetchColumn(),
    'total_owners'      => (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'owner'")->fetchColumn(),
    'total_hostels'     => (int) $pdo->query('SELECT COUNT(*) FROM hostels')->fetchColumn(),
    'pending_approvals' => (int) $pdo->query("SELECT COUNT(*) FROM hostels WHERE approval_status = 'pending'")->fetchColumn(),
    'total_bookings'    => (int) $pdo->query('SELECT COUNT(*) FROM bookings')->fetchColumn(),
    'total_reviews'     => (int) $pdo->query('SELECT COUNT(*) FROM reviews')->fetchColumn(),
];

$cityStats = $pdo->query("SELECT city, COUNT(*) AS hostel_count FROM hostels GROUP BY city ORDER BY hostel_count DESC")->fetchAll();

jsonResponse([
    'success'    => true,
    'stats'      => $stats,
    'city_stats' => $cityStats,
]);
