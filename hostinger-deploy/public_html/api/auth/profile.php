<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('GET');
$authUser = getCurrentUser();

if (!$authUser) {
    jsonResponse([
        'success'       => true,
        'authenticated' => false,
        'user'          => null,
        'csrf_token'    => $_SESSION['csrf_token'],
    ]);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare('SELECT id, full_name, email, phone, role, preferred_language, profile_image, created_at FROM users WHERE id = ? LIMIT 1');
$stmt->execute([$authUser['id']]);
$user = $stmt->fetch();

if (!$user) {
    jsonResponse(['success' => true, 'authenticated' => false, 'user' => null]);
}

jsonResponse([
    'success'       => true,
    'authenticated' => true,
    'csrf_token'    => $_SESSION['csrf_token'],
    'user'          => $user,
]);
