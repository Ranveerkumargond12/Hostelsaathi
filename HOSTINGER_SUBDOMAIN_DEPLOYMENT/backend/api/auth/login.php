<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/rate_limit.php';

requireMethod('POST');

// Rate limit: max 10 login attempts per minute per IP
rateLimitOrDeny('login', 10, 60);

$data = getJsonInput();

$identifier = sanitizeText($data['identifier'] ?? ($data['email'] ?? ''));
$password   = (string) ($data['password'] ?? '');

if ($identifier === '' || $password === '') {
    jsonResponse(['success' => false, 'message' => 'Email/mobile and password are required.'], 422);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare('SELECT id, full_name, email, phone, password, role, preferred_language, profile_image, created_at FROM users WHERE email = ? OR phone = ? LIMIT 1');
$stmt->execute([strtolower($identifier), preg_replace('/[^0-9+]/', '', $identifier)]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password'])) {
    jsonResponse(['success' => false, 'message' => 'Invalid credentials. Please check your email/mobile and password.'], 401);
}

session_regenerate_id(true);
$_SESSION['user_id']   = (int) $user['id'];
$_SESSION['user_role'] = $user['role'];

unset($user['password']);

jsonResponse([
    'success'    => true,
    'message'    => 'Logged in successfully.',
    'csrf_token' => $_SESSION['csrf_token'],
    'user'       => $user,
]);
