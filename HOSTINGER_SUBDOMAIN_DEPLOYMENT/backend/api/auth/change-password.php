<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('POST');
$authUser = requireAuth();
verifyCsrfToken();

$data = getJsonInput();
$current = (string) ($data['current_password'] ?? '');
$newPass = (string) ($data['new_password'] ?? '');

if (strlen($newPass) < 6) {
    jsonResponse(['success' => false, 'message' => 'New password must be at least 6 characters.'], 422);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare('SELECT password FROM users WHERE id = ?');
$stmt->execute([$authUser['id']]);
$row = $stmt->fetch();

if (!$row || !password_verify($current, $row['password'])) {
    jsonResponse(['success' => false, 'message' => 'Current password is incorrect.'], 401);
}

$upd = $pdo->prepare('UPDATE users SET password = ? WHERE id = ?');
$upd->execute([password_hash($newPass, PASSWORD_BCRYPT), $authUser['id']]);

jsonResponse(['success' => true, 'message' => 'Password changed successfully.']);
