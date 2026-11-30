<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/rate_limit.php';
require_once __DIR__ . '/../../services/NotificationService.php';

requireMethod('POST');
verifyCsrfToken();

// Rate limit: max 5 registrations per 10 minutes per IP
rateLimitOrDeny('register', 5, 600);

$data = getJsonInput();

$fullName = sanitizeText($data['full_name'] ?? '');
$email    = strtolower(sanitizeText($data['email'] ?? ''));
$phone    = preg_replace('/[^0-9+]/', '', sanitizeText($data['phone'] ?? ''));
$password = (string) ($data['password'] ?? '');
$confirm  = (string) ($data['confirm_password'] ?? '');
$role     = sanitizeText($data['role'] ?? 'student');
$lang     = sanitizeText($data['preferred_language'] ?? 'en');

$allowedRoles = ['student', 'owner'];
if (!in_array($role, $allowedRoles, true)) {
    $role = 'student';
}

if (strlen($fullName) < 2) {
    jsonResponse(['success' => false, 'message' => 'Full name must be at least 2 characters.'], 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(['success' => false, 'message' => 'Please enter a valid email address.'], 422);
}
if (strlen($phone) < 10) {
    jsonResponse(['success' => false, 'message' => 'Please enter a valid 10-digit mobile number.'], 422);
}
if (strlen($password) < 6) {
    jsonResponse(['success' => false, 'message' => 'Password must be at least 6 characters long.'], 422);
}
if ($confirm !== '' && $password !== $confirm) {
    jsonResponse(['success' => false, 'message' => 'Passwords do not match.'], 422);
}

$pdo = getDBConnection();

$stmt = $pdo->prepare('SELECT id FROM users WHERE email = ? OR phone = ? LIMIT 1');
$stmt->execute([$email, $phone]);
if ($stmt->fetch()) {
    jsonResponse(['success' => false, 'message' => 'An account with this email or mobile number already exists.'], 409);
}

$hashed = password_hash($password, PASSWORD_BCRYPT);
$insert = $pdo->prepare('INSERT INTO users (full_name, email, phone, password, role, preferred_language) VALUES (?, ?, ?, ?, ?, ?)');
$insert->execute([$fullName, $email, $phone, $hashed, $role, $lang]);

$userId = (int) $pdo->lastInsertId();
createNotification($pdo, $userId, 'Welcome to HostelSaathi!', 'Your account is ready. Explore verified hostels across India.', [
    'type'           => 'welcome',
    'action_url'     => $role === 'owner' ? '/owner' : '/explore',
    'channels'       => ['in_app', 'email'],
    'email_template' => 'welcome',
]);
NotificationService::notifyAdmins(
    $pdo,
    'new_user_registered',
    $role === 'owner' ? 'New Owner Registered' : 'New Student Registered',
    "{$fullName} ({$email}) registered as {$role}.",
    ['action_url' => '/admin/users']
);

session_regenerate_id(true);
$_SESSION['user_id']            = $userId;
$_SESSION['user_role']          = $role;
$_SESSION['last_activity']      = time();
$_SESSION['session_created_at'] = time();
$_SESSION['csrf_token']         = bin2hex(random_bytes(32));

jsonResponse([
    'success' => true,
    'message' => 'Registration successful!',
    'csrf_token' => $_SESSION['csrf_token'],
    'user' => [
        'id'                 => $userId,
        'full_name'          => $fullName,
        'email'              => $email,
        'phone'              => $phone,
        'role'               => $role,
        'preferred_language' => $lang,
        'profile_image'      => null,
    ],
], 201);
