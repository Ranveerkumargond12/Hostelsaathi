<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/otp.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/rate_limit.php';
require_once __DIR__ . '/../../services/NotificationService.php';

requireMethod('POST');
verifyCsrfToken();

// Rate limit: max 15 OTP verification attempts per 5 minutes
rateLimitOrDeny('otp_verify', 15, 300);

$data = getJsonInput();
$rawPhone = sanitizeText((string) ($data['phone'] ?? ''));
$otp      = trim((string) ($data['otp'] ?? ''));
$lang     = sanitizeText((string) ($data['preferred_language'] ?? 'en'));
$allowedLangs = ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn'];
if (!in_array($lang, $allowedLangs, true)) {
    $lang = 'en';
}

$phone = normalizeIndianMobile($rawPhone);
if ($phone === '') {
    jsonResponse(['success' => false, 'message' => 'Please enter a valid 10-digit Indian mobile number (starting with 6-9).'], 422);
}

if (!preg_match('/^\d{4}$/', $otp)) {
    jsonResponse(['success' => false, 'message' => 'Please enter a valid 4-digit numeric OTP.'], 422);
}

$pdo = getDBConnection();
$demoMode = isDemoOtpMode($pdo);

if (!$demoMode) {
    // Placeholder for future real SMS OTP provider verification
    jsonResponse(['success' => false, 'message' => 'SMS OTP provider is not configured. Enable Demo OTP Mode to continue.'], 503);
}

$pdo->beginTransaction();
try {
    // Lock matching phone row if it exists to prevent duplicate concurrent registrations
    $stmt = $pdo->prepare('SELECT id, full_name, email, phone, role, preferred_language, profile_image, created_at FROM users WHERE phone = ? LIMIT 1 FOR UPDATE');
    $stmt->execute([$phone]);
    $user = $stmt->fetch();

    $isNewUser = false;

    if (!$user) {
        $isNewUser = true;
        $fullName  = 'HostelSaathi User ' . substr($phone, -4);
        $email     = 'mobile_' . $phone . '@phone.hostelsaathi.local';
        $randomPwd = password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT);
        $role      = 'student';

        $ins = $pdo->prepare('INSERT INTO users (full_name, email, phone, password, role, preferred_language) VALUES (?, ?, ?, ?, ?, ?)');
        $ins->execute([$fullName, $email, $phone, $randomPwd, $role, $lang]);
        $userId = (int) $pdo->lastInsertId();

        $fetch = $pdo->prepare('SELECT id, full_name, email, phone, role, preferred_language, profile_image, created_at FROM users WHERE id = ? LIMIT 1');
        $fetch->execute([$userId]);
        $user = $fetch->fetch();

        createNotification($pdo, $userId, 'Welcome to HostelSaathi!', 'Your account was created via Voice/Mobile Demo Verification. Explore verified hostels across India.', [
            'type'       => 'welcome',
            'action_url' => '/explore',
            'channels'   => ['in_app'],
        ]);
        NotificationService::notifyAdmins(
            $pdo,
            'new_user_registered',
            'New Student Registered (Mobile)',
            "{$fullName} ({$phone}) registered via Demo OTP.",
            ['action_url' => '/admin/users']
        );
    }

    $pdo->commit();

    session_regenerate_id(true);
    $_SESSION['user_id']            = (int) $user['id'];
    $_SESSION['user_role']          = $user['role'];
    $_SESSION['last_activity']      = time();
    $_SESSION['session_created_at'] = time();
    $_SESSION['csrf_token']         = bin2hex(random_bytes(32));

    jsonResponse([
        'success'     => true,
        'demo_mode'   => true,
        'is_new_user' => $isNewUser,
        'message'     => $isNewUser ? 'Demo OTP verified. Account created & logged in!' : 'Demo OTP verified. Logged in successfully!',
        'csrf_token'  => $_SESSION['csrf_token'],
        'user'        => $user,
    ], $isNewUser ? 201 : 200);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('OTP verify error: ' . $e->getMessage());
    jsonResponse(['success' => false, 'message' => 'Unable to verify OTP right now. Please try again.'], 500);
}
