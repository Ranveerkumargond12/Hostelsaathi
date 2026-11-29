<?php
/**
 * GET /api/hostels/cities.php
 * Returns distinct cities and localities from approved/active hostels.
 * Used by frontend to build dynamic voice command lists.
 */
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';

requireMethod('GET');

$pdo = getDBConnection();

$cities = $pdo
    ->query("SELECT DISTINCT city FROM hostels WHERE approval_status = 'approved' AND city != '' ORDER BY city ASC")
    ->fetchAll(PDO::FETCH_COLUMN);

$localities = $pdo
    ->query("SELECT DISTINCT locality FROM hostels WHERE approval_status = 'approved' AND locality != '' ORDER BY locality ASC")
    ->fetchAll(PDO::FETCH_COLUMN);

jsonResponse([
    'success'    => true,
    'cities'     => array_values(array_filter($cities)),
    'localities' => array_values(array_filter($localities)),
]);
