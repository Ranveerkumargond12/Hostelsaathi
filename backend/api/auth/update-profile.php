<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('POST');
$authUser = requireAuth();
verifyCsrfToken();

$data = getJsonInput();
$fullName = sanitizeText($data['full_name'] ?? '');
$phone    = preg_replace('/[^0-9+]/', '', sanitizeText($data['phone'] ?? ''));
$lang     = sanitizeText($data['preferred_language'] ?? 'en');

if (strlen($fullName) < 2) {
    jsonResponse(['success' => false, 'message' => 'Full name must be at least 2 characters.'], 422);
}
if (strlen($phone) < 10) {
    jsonResponse(['success' => false, 'message' => 'Valid phone number is required.'], 422);
}

$pdo = getDBConnection();
$dup = $pdo->prepare('SELECT id FROM users WHERE phone = ? AND id != ? LIMIT 1');
$dup->execute([$phone, $authUser['id']]);
if ($dup->fetch()) {
    jsonResponse(['success' => false, 'message' => 'Phone number is already used by another account.'], 409);
}

$stmt = $pdo->prepare('UPDATE users SET full_name = ?, phone = ?, preferred_language = ? WHERE id = ?');
$stmt->execute([$fullName, $phone, $lang, $authUser['id']]);

$userStmt = $pdo->prepare('SELECT id, full_name, email, phone, role, preferred_language, profile_image, created_at FROM users WHERE id = ?');
$userStmt->execute([$authUser['id']]);

jsonResponse([
    'success' => true,
    'message' => 'Profile updated successfully.',
    'user'    => $userStmt->fetch(),
]);
