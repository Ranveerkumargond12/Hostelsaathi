<?php
/**
 * CORS & Secure Session Bootstrap
 */
require_once __DIR__ . '/env_loader.php';
ini_set('display_errors', '0');
ini_set('log_errors', '1');

$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:5175',
    'http://127.0.0.1:5175',
    'http://localhost:3000',
    'http://localhost',
    'https://hostelsaathi.com',
    'https://www.hostelsaathi.com',
    'https://hostelsaathi.in',
    'https://www.hostelsaathi.in',
    'https://hostelsaathi.binakamke.com',
];
if ($envOrigin = getenv('CORS_ALLOWED_ORIGIN')) {
    foreach (explode(',', $envOrigin) as $item) {
        $trimmed = rtrim(trim($item), '/');
        if ($trimmed !== '') {
            $allowedOrigins[] = $trimmed;
        }
    }
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
header('Vary: Origin');
if ($origin !== '' && in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
}

header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', '604800');
    $isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_set_cookie_params([
        'lifetime' => 86400 * 7,
        'path'     => '/',
        'domain'   => '',
        'secure'   => $isSecure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

// Enforce server-side idle (24h) and absolute (7d) session expiration
$now = time();
$idleTimeout = 86400;
$absoluteLifetime = 86400 * 7;
if (!empty($_SESSION['user_id'])) {
    $lastActivity = (int) ($_SESSION['last_activity'] ?? 0);
    $createdAt    = (int) ($_SESSION['session_created_at'] ?? 0);
    $isExpired = $lastActivity <= 0 || $createdAt <= 0
        || ($now - $lastActivity) > $idleTimeout
        || ($now - $createdAt) > $absoluteLifetime;

    if ($isExpired) {
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    } else {
        $_SESSION['last_activity'] = $now;
        if ($createdAt === 0) {
            $_SESSION['session_created_at'] = $now;
        }
    }
}

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}
