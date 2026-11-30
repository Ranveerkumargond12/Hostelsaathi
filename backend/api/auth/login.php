<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/rate_limit.php';

requireMethod('POST');
verifyCsrfToken();

// Rate limit: max 10 login attempts per minute per IP
rateLimitOrDeny('login', 10, 60);

$data = getJsonInput();

$identifier = strtolower(sanitizeText($data['identifier'] ?? ($data['email'] ?? '')));
$password   = (string) ($data['password'] ?? '');

if ($identifier === '' || $password === '') {
    jsonResponse(['success' => false, 'message' => 'Email/mobile and password are required.'], 422);
}

$pdo = getDBConnection();

if (strpos($identifier, '@') !== false) {
    $email = strtolower($identifier);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['success' => false, 'message' => 'Please enter a valid email address.'], 422);
    }
    $stmt = $pdo->prepare('SELECT id, full_name, email, phone, password, role, preferred_language, profile_image, created_at FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
} else {
    $phone = preg_replace('/[^0-9+]/', '', $identifier);
    $digitsOnly = preg_replace('/\D+/', '', $identifier);
    if (strlen($digitsOnly) < 10) {
        jsonResponse(['success' => false, 'message' => 'Please enter a valid email address or 10-digit mobile number.'], 422);
    }
    $last10 = substr($digitsOnly, -10);
    $stmt = $pdo->prepare('SELECT id, full_name, email, phone, password, role, preferred_language, profile_image, created_at FROM users WHERE phone = ? OR phone = ? LIMIT 1');
    $stmt->execute([$phone, $last10]);
}

$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password'])) {
    jsonResponse(['success' => false, 'message' => 'Invalid credentials. Please check your email/mobile and password.'], 401);
}

session_regenerate_id(true);
$_SESSION['user_id']            = (int) $user['id'];
$_SESSION['user_role']          = $user['role'];
$_SESSION['last_activity']      = time();
$_SESSION['session_created_at'] = time();
$_SESSION['csrf_token']         = bin2hex(random_bytes(32));

unset($user['password']);

jsonResponse([
    'success'    => true,
    'message'    => 'Logged in successfully.',
    'csrf_token' => $_SESSION['csrf_token'],
    'user'       => $user,
]);
