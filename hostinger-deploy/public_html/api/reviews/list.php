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
$stmt = $pdo->prepare('SELECT r.*, u.full_name, u.profile_image FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.hostel_id = ? ORDER BY r.created_at DESC');
$stmt->execute([$hostelId]);

jsonResponse(['success' => true, 'reviews' => $stmt->fetchAll()]);
