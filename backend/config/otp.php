<?php
/**
 * HostelSaathi – OTP & Demo Verification Configuration
 * Demo OTP is available only when explicitly enabled in a local/development
 * environment. It is never enabled by a database setting on production.
 * Ready for future real SMS OTP provider integration.
 */

function isDemoOtpMode(?PDO $pdo = null): bool
{
    $environment = strtolower(trim((string) (getenv('HS_APP_ENV') ?: 'production')));
    $isDevelopment = in_array($environment, ['local', 'development', 'test'], true);
    $demoEnabled = filter_var(getenv('DEMO_OTP_MODE') ?: 'false', FILTER_VALIDATE_BOOLEAN);
    return $isDevelopment && $demoEnabled;
}

/**
 * Normalizes a spoken/typed Indian mobile number to 10 digits if valid, else ''.
 */
function normalizeIndianMobile(string $raw): string
{
    $digits = preg_replace('/\D+/', '', $raw);
    if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
        $digits = substr($digits, 2);
    } elseif (strlen($digits) === 11 && str_starts_with($digits, '0')) {
        $digits = substr($digits, 1);
    }
    return preg_match('/^[6-9]\d{9}$/', $digits) ? $digits : '';
}
