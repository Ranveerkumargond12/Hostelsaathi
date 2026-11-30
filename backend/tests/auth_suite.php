<?php
/**
 * Safe authentication unit/contract checks.
 * Run: php backend/tests/auth_suite.php
 * This suite uses synthetic values and never connects to or mutates a database.
 */

require_once __DIR__ . '/../middleware/rate_limit.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../config/otp.php';

$results = [];
function recordTest(string $name, bool $passed, string $detail = ''): void
{
    global $results;
    $results[] = ['name' => $name, 'passed' => $passed];
    printf("[%s] %s%s\n", $passed ? 'PASS' : 'FAIL', $name, $detail !== '' ? " — $detail" : '');
}

$repo = dirname(__DIR__, 2);
$login = file_get_contents(__DIR__ . '/../api/auth/login.php');
$register = file_get_contents(__DIR__ . '/../api/auth/register.php');
$logout = file_get_contents(__DIR__ . '/../api/auth/logout.php');
$session = file_get_contents(__DIR__ . '/../config/cors.php');
$frontendApi = file_get_contents($repo . '/frontend/src/services/api.js');
$loginPage = file_get_contents($repo . '/frontend/src/pages/LoginPage.jsx');
$registerPage = file_get_contents($repo . '/frontend/src/pages/RegisterPage.jsx');
$otpPage = file_get_contents($repo . '/frontend/src/pages/OtpVerificationPage.jsx');
$viteConfig = file_get_contents($repo . '/frontend/vite.config.js');
$frontendEnv = file_get_contents($repo . '/frontend/.env');
$cors = file_get_contents(__DIR__ . '/../config/cors.php');
$voiceNavigator = file_get_contents($repo . '/frontend/src/components/VoiceNavigator.jsx');
$frontendAuthorization = file_get_contents($repo . '/frontend/src/utils/authorization.js');
$adminUsersApi = file_get_contents(__DIR__ . '/../api/admin/users.php');
$schema = file_get_contents($repo . '/database/hostelsaathi.sql');

$password = 'SyntheticOnly!42';
$hash = password_hash($password, PASSWORD_DEFAULT);
recordTest('Password hashes verify with password_verify()', $hash !== $password && password_verify($password, $hash) && !password_verify('incorrect', $hash));
recordTest('Login uses password_verify and a prepared user lookup', str_contains($login, 'password_verify(') && str_contains($login, '$pdo->prepare('));
recordTest('Login response removes password hash', str_contains($login, "unset(\$user['password'])"));
recordTest('Login, registration, and logout require CSRF validation', str_contains($login, 'verifyCsrfToken();') && str_contains($register, 'verifyCsrfToken();') && str_contains($logout, 'verifyCsrfToken();'));
recordTest('Session cookies set HttpOnly, SameSite, and HTTPS Secure flags', str_contains($session, "'httponly' => true") && str_contains($session, "'samesite' => 'Lax'") && str_contains($session, "'secure'   => \$isSecure"));
recordTest('Session ID regenerates after login', str_contains($login, 'session_regenerate_id(true)'));
recordTest('Frontend defaults to same-origin API and includes credentials', !str_contains($frontendApi, "'http://localhost:8085'") && str_contains($frontendApi, 'withCredentials: true'));
recordTest('Email/password is the default login mode', str_contains($loginPage, "useState(prefilledPhone ? 'voice' : 'password')"));
recordTest('OTP phone survives refresh and clears after success', str_contains($loginPage, "sessionStorage.setItem('hs.pendingOtpPhone'") && str_contains($otpPage, "sessionStorage.getItem('hs.pendingOtpPhone'") && str_contains($otpPage, "sessionStorage.removeItem('hs.pendingOtpPhone')"));
recordTest('Vite dev uses its same-origin API proxy and allows port 5175', str_contains($frontendEnv, 'VITE_API_BASE_URL=') && str_contains($viteConfig, "'/api'") && str_contains($cors, "'http://localhost:5175'"));
$otpReturn = strpos($voiceNavigator, 'if (isOtpPage) return null;');
$lastEffect = strrpos($voiceNavigator, 'useEffect(');
recordTest('VoiceNavigator keeps hook order across route changes', $otpReturn !== false && $lastEffect !== false && $otpReturn > $lastEffect && !str_contains($voiceNavigator, "if (location.pathname.startsWith('/verify-otp')) return null;"));
recordTest('Only user ID 1 with the admin database role is an admin', isAdminUser(['id' => 1, 'role' => 'admin']) && !isAdminUser(['id' => 2, 'role' => 'admin']) && !isAdminUser(['id' => 1, 'role' => 'student']));
recordTest('Frontend and role editor enforce fixed admin ID 1', str_contains($frontendAuthorization, 'ADMIN_USER_ID = 1') && str_contains($adminUsersApi, '$userId !== HS_ADMIN_USER_ID'));
recordTest('Demo account autofill is restricted to development builds', str_contains($loginPage, 'import.meta.env.DEV ? [') && str_contains($loginPage, 'admin@hostelsaathi.in') && str_contains($loginPage, 'rajesh.owner@example.com') && str_contains($loginPage, 'aarav.student@example.com'));
recordTest('Role-specific English and Hindi voice login commands are registered', str_contains($loginPage, "'admin login'") && str_contains($loginPage, "'एडमिन'") && str_contains($loginPage, "'student login'") && str_contains($loginPage, "'छात्र'") && str_contains($loginPage, "'hostel login'") && str_contains($loginPage, "'हॉस्टल'") && str_contains($loginPage, 'useVoiceCommands(demoVoiceCommands)'));
recordTest('New registration roles are limited to user/student and owner', str_contains($register, "\$allowedRoles = ['student', 'owner'];") && !str_contains($registerPage, 'value="professional"'));
recordTest('Local SQL schema preserves all four existing role values', str_contains($schema, "ENUM('student', 'professional', 'owner', 'admin')"));

$originalEnvironment = getenv('HS_APP_ENV');
$originalDemo = getenv('DEMO_OTP_MODE');
putenv('HS_APP_ENV=production');
putenv('DEMO_OTP_MODE=true');
$productionOtpDisabled = !isDemoOtpMode();
putenv('HS_APP_ENV=local');
$localOtpEnabled = isDemoOtpMode();
putenv('DEMO_OTP_MODE=false');
$localOtpDisabled = !isDemoOtpMode();
recordTest('Demo OTP is local-only and requires explicit opt-in', $productionOtpDisabled && $localOtpEnabled && $localOtpDisabled);
if ($originalEnvironment === false) putenv('HS_APP_ENV'); else putenv('HS_APP_ENV=' . $originalEnvironment);
if ($originalDemo === false) putenv('DEMO_OTP_MODE'); else putenv('DEMO_OTP_MODE=' . $originalDemo);

$testKey = 'suite_' . bin2hex(random_bytes(8));
$testIp = '192.0.2.' . random_int(1, 254);
$allowed = consumeRateLimit($testKey, $testIp, 2, 60) === null
    && consumeRateLimit($testKey, $testIp, 2, 60) === null;
$blockedFor = consumeRateLimit($testKey, $testIp, 2, 60);
recordTest('Shared rate limiter allows two requests and blocks the third', $allowed && is_int($blockedFor) && $blockedFor > 0);

$failed = array_filter($results, static fn(array $result): bool => !$result['passed']);
printf("\nUnit/contract checks: %d | Passed: %d | Failed: %d\n", count($results), count($results) - count($failed), count($failed));
echo "Database, browser, and production integration scenarios are not exercised by this suite.\n";
exit(count($failed) > 0 ? 1 : 0);
