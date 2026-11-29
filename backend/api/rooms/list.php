<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';

requireMethod('GET');
$hostelId = isset($_GET['hostel_id']) ? (int) $_GET['hostel_id'] : 0;
if ($hostelId <= 0) {
    jsonResponse(['success' => false, 'message' => 'hostel_id is required.'], 422);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare('SELECT * FROM rooms WHERE hostel_id = ? ORDER BY price ASC');
$stmt->execute([$hostelId]);

jsonResponse(['success' => true, 'rooms' => $stmt->fetchAll()]);
