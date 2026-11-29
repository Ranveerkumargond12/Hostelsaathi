<?php
/**
 * HostelSaathi – In-process rate limiter using APCu (falls back to session-based)
 * Usage: rateLimitOrDeny('login', 10, 60);  // max 10 attempts per 60 seconds per IP
 */

function rateLimitOrDeny(string $key, int $maxAttempts, int $windowSeconds): void
{
    $ip       = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $cacheKey = "rl_{$key}_{$ip}";

    // --- APCu path (fastest, shared memory) ---
    if (function_exists('apcu_fetch')) {
        $count = apcu_fetch($cacheKey, $exists);
        if (!$exists) {
            apcu_store($cacheKey, 1, $windowSeconds);
            return;
        }
        if ((int) $count >= $maxAttempts) {
            http_response_code(429);
            header('Retry-After: ' . $windowSeconds);
            echo json_encode([
                'success' => false,
                'message' => 'Too many requests. Please wait and try again.',
                'retry_after' => $windowSeconds,
            ]);
            exit;
        }
        apcu_inc($cacheKey);
        return;
    }

    // --- Session-based fallback (single-process safe) ---
    if (session_status() === PHP_SESSION_NONE) {
        // Session should already be started via cors.php; just use it
        return; // Skip rate limit if session not available
    }

    $now = time();
    $slotKey = "rl_{$key}";

    if (!isset($_SESSION[$slotKey])) {
        $_SESSION[$slotKey] = ['count' => 0, 'reset_at' => $now + $windowSeconds];
    }

    if ($now > $_SESSION[$slotKey]['reset_at']) {
        $_SESSION[$slotKey] = ['count' => 0, 'reset_at' => $now + $windowSeconds];
    }

    $_SESSION[$slotKey]['count']++;

    if ($_SESSION[$slotKey]['count'] > $maxAttempts) {
        http_response_code(429);
        header('Retry-After: ' . $windowSeconds);
        echo json_encode([
            'success' => false,
            'message' => 'Too many requests. Please wait and try again.',
            'retry_after' => $windowSeconds,
        ]);
        exit;
    }
}
