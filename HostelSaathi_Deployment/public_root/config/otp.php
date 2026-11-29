<?php
/**
 * HostelSaathi – OTP & Demo Verification Configuration
 * Demo Mode is enabled by default and configurable via DEMO_OTP_MODE env var
 * or `platform_settings` (`demo_otp_mode`).
 * Ready for future real SMS OTP provider integration.
 */

function isDemoOtpMode(?PDO $pdo = null): bool
{
    $envVal = getenv('DEMO_OTP_MODE');
    if ($envVal !== false && trim((string) $envVal) !== '') {
        return filter_var($envVal, FILTER_VALIDATE_BOOLEAN);
    }

    if ($pdo !== null) {
        try {
            $stmt = $pdo->prepare("SELECT setting_value FROM platform_settings WHERE setting_key = 'demo_otp_mode' LIMIT 1");
            $stmt->execute();
            $dbVal = $stmt->fetchColumn();
            if ($dbVal !== false) {
                return filter_var($dbVal, FILTER_VALIDATE_BOOLEAN);
            }
        } catch (Throwable $e) {
            // Fall back to default true if platform_settings is unavailable
        }
    }

    return true;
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
