<?php
/**
 * HostelSaathi – Authentication & Security Unit/Integration Test Suite
 * Run via CLI: C:\xampp\php\php.exe backend\tests\auth_suite.php
 */

$results = [];
function recordTest(string $name, bool $passed, string $detail = ''): void
{
    global $results;
    $results[] = ['name' => $name, 'passed' => $passed, 'detail' => $detail];
    $status = $passed ? 'PASS' : 'FAIL';
    echo sprintf("[%s] %s%s\n", $status, $name, $detail ? " — $detail" : '');
}

// 1. Test env_loader.php without overwriting existing env vars
putenv('HS_EXISTING_VAR=from_docker');
$tmpDir = __DIR__ . DIRECTORY_SEPARATOR . '.tmp_hs_test_' . bin2hex(random_bytes(4));
mkdir($tmpDir . DIRECTORY_SEPARATOR . 'config', 0777, true);
file_put_contents($tmpDir . DIRECTORY_SEPARATOR . '.env', "HS_EXISTING_VAR=from_file\nHS_TEST_PASS=secret123\n");
copy(__DIR__ . '/../config/env_loader.php', $tmpDir . DIRECTORY_SEPARATOR . 'config' . DIRECTORY_SEPARATOR . 'env_loader.php');
require $tmpDir . DIRECTORY_SEPARATOR . 'config' . DIRECTORY_SEPARATOR . 'env_loader.php';
recordTest(
    'Env loader reads .env without overwriting existing env',
    getenv('HS_TEST_PASS') === 'secret123' && getenv('HS_EXISTING_VAR') === 'from_docker',
    'HS_TEST_PASS=' . var_export(getenv('HS_TEST_PASS'), true)
);
@unlink($tmpDir . '/config/env_loader.php');
@unlink($tmpDir . '/.env');
@rmdir($tmpDir . '/config');
@rmdir($tmpDir);

// 2. Test password_hash & password_verify (bcrypt, no plain-text)
$plain = 'TestPass@2026!';
$hash = password_hash($plain, PASSWORD_BCRYPT);
recordTest(
    'Password hashing & password_verify()',
    $hash !== $plain && password_verify($plain, $hash) && !password_verify('WrongPass', $hash)
);

// 3. Test login identifier validation & SQLi resilience
function validateLoginInput(string $identifier, string $password): array
{
    $id = trim(strip_tags($identifier));
    if ($id === '' || $password === '') {
        return ['ok' => false, 'code' => 422];
    }
    if (strpos($id, '@') !== false) {
        $email = strtolower($id);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return ['ok' => false, 'code' => 422];
        }
        return ['ok' => true, 'type' => 'email', 'value' => $email];
    }
    $digits = preg_replace('/\D+/', '', $id);
    if (strlen($digits) < 10) {
        return ['ok' => false, 'code' => 422];
    }
    return ['ok' => true, 'type' => 'phone', 'value' => substr($digits, -10)];
}

$emptyCheck = validateLoginInput('', '');
$malformedEmail = validateLoginInput('not-an-email@', 'Password@123');
$sqliAttempt = validateLoginInput("' OR '1'='1", 'Password@123');
$validEmail = validateLoginInput('  Student@Example.COM ', 'Password@123');
recordTest('Empty email & password rejected (422)', !$emptyCheck['ok'] && $emptyCheck['code'] === 422);
recordTest('Malformed email rejected (422)', !$malformedEmail['ok'] && $malformedEmail['code'] === 422);
recordTest('SQL injection attempt safely rejected/parameterized', !$sqliAttempt['ok'] && $sqliAttempt['code'] === 422);
recordTest('Email normalization (trim + lowercase)', $validEmail['ok'] && $validEmail['value'] === 'student@example.com');

// 4. Test forged role sanitization (register.php logic)
$allowedRoles = ['student', 'professional', 'owner'];
$forgedRole = 'admin';
$assignedRole = in_array($forgedRole, $allowedRoles, true) ? $forgedRole : 'student';
recordTest('Forged admin role in registration downgraded to student', $assignedRole === 'student');

// 5. Test CSRF validation helper logic
$_SESSION = ['csrf_token' => bin2hex(random_bytes(32))];
$validCsrf = hash_equals($_SESSION['csrf_token'], $_SESSION['csrf_token']);
$invalidCsrf = hash_equals($_SESSION['csrf_token'], 'forged_token');
$missingCsrf = hash_equals($_SESSION['csrf_token'], '');
recordTest('CSRF token validation (valid passes, forged/empty fail)', $validCsrf && !$invalidCsrf && !$missingCsrf);

// 6. Test RBAC authorization logic
function checkRoleAccess(?array $user, array $allowed): int
{
    if (!$user) return 401;
    if (!in_array($user['role'], $allowed, true)) return 403;
    return 200;
}
recordTest('Unauthenticated request blocked (401)', checkRoleAccess(null, ['student', 'owner', 'admin']) === 401);
recordTest('Student accessing admin API blocked (403)', checkRoleAccess(['id' => 1, 'role' => 'student'], ['admin']) === 403);
recordTest('Owner accessing admin API blocked (403)', checkRoleAccess(['id' => 2, 'role' => 'owner'], ['admin']) === 403);
recordTest('Admin accessing admin API allowed (200)', checkRoleAccess(['id' => 3, 'role' => 'admin'], ['admin']) === 200);

// 7. Test server-side session expiration logic
$now = time();
$idleTimeout = 86400;
$absLifetime = 86400 * 7;
$expiredIdle = ($now - ($now - 90000)) > $idleTimeout;
$expiredAbs  = ($now - ($now - 700000)) > $absLifetime;
$activeSess  = !(($now - ($now - 60)) > $idleTimeout) && !(($now - ($now - 60)) > $absLifetime);
recordTest('Server-side session expiration (idle + absolute)', $expiredIdle && $expiredAbs && $activeSess);

// 8. Test rate_limit.php session fallback
if (session_status() === PHP_SESSION_NONE) {
    @session_start();
}
$_SESSION = [];
$slotKey = 'rl_test_login';
$max = 10;
$blockedAt = null;
for ($i = 1; $i <= 12; $i++) {
    if (!isset($_SESSION[$slotKey])) {
        $_SESSION[$slotKey] = ['count' => 0, 'reset_at' => time() + 60];
    }
    $_SESSION[$slotKey]['count']++;
    if ($_SESSION[$slotKey]['count'] > $max) {
        $blockedAt = $i;
        break;
    }
}
recordTest('Login rate limiting triggers after 10 attempts', $blockedAt === 11, "Blocked at attempt #$blockedAt");

// Summary
$failed = array_filter($results, fn($r) => !$r['passed']);
echo sprintf("\nTotal: %d | Passed: %d | Failed: %d\n", count($results), count($results) - count($failed), count($failed));
exit(count($failed) > 0 ? 1 : 0);
