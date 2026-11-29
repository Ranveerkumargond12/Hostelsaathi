<?php
/**
 * HostelSaathi – Hostinger .env Loader
 * Reads key=value pairs from outside public_html (../hostelsaathi-config/.env)
 * with fallback to public_html/.env if parent directory access is restricted.
 * Existing environment variables (e.g. Docker) are never overwritten.
 */
if (!defined('HS_ENV_LOADED')) {
    define('HS_ENV_LOADED', true);
    $candidates = [
        dirname(__DIR__, 2) . '/hostelsaathi-config/.env',
        dirname(__DIR__) . '/.env',
    ];
    foreach ($candidates as $envFile) {
        if (is_file($envFile) && is_readable($envFile)) {
            $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            if (is_array($lines)) {
                foreach ($lines as $line) {
                    $trimmed = trim($line);
                    if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                        continue;
                    }
                    $eqPos = strpos($trimmed, '=');
                    if ($eqPos === false) {
                        continue;
                    }
                    $key = trim(substr($trimmed, 0, $eqPos));
                    $val = trim(substr($trimmed, $eqPos + 1));
                    $val = trim($val, "\"'");
                    if ($key !== '' && getenv($key) === false) {
                        putenv("$key=$val");
                        $_ENV[$key] = $val;
                    }
                }
            }
            break;
        }
    }
}
