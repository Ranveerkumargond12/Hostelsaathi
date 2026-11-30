<?php
/**
 * Cross-session rate limiting for shared-hosting and Docker deployments.
 * State is stored in the OS temporary directory and serialized with flock, so
 * separate PHP requests and PHP workers on the same host share the same limit.
 */

function consumeRateLimit(string $key, string $clientIp, int $maxAttempts, int $windowSeconds): ?int
{
    $directory = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR)
        . DIRECTORY_SEPARATOR . 'hostelsaathi-rate-limit';
    if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) {
        error_log('HostelSaathi rate limiter could not create its temporary storage directory.');
        return 0;
    }

    $path = $directory . DIRECTORY_SEPARATOR . hash('sha256', $key . "\0" . $clientIp) . '.json';
    $handle = @fopen($path, 'c+');
    if ($handle === false || !flock($handle, LOCK_EX)) {
        if (is_resource($handle)) {
            fclose($handle);
        }
        error_log('HostelSaathi rate limiter could not lock its temporary storage file.');
        return 0;
    }

    rewind($handle);
    $raw = stream_get_contents($handle);
    $state = is_string($raw) ? json_decode($raw, true) : null;
    $now = time();
    if (!is_array($state) || !isset($state['count'], $state['reset_at']) || $now >= (int) $state['reset_at']) {
        $state = ['count' => 0, 'reset_at' => $now + $windowSeconds];
    }

    $retryAfter = null;
    if ((int) $state['count'] >= $maxAttempts) {
        $retryAfter = max(1, (int) $state['reset_at'] - $now);
    } else {
        $state['count']++;
    }

    rewind($handle);
    ftruncate($handle, 0);
    fwrite($handle, json_encode($state));
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
    @chmod($path, 0600);

    return $retryAfter;
}

function rateLimitOrDeny(string $key, int $maxAttempts, int $windowSeconds): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $retryAfter = consumeRateLimit($key, $ip, $maxAttempts, $windowSeconds);
    if ($retryAfter === null) {
        return;
    }

    if ($retryAfter === 0) {
        http_response_code(503);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'message' => 'Authentication is temporarily unavailable. Please try again later.']);
        exit;
    }

    http_response_code(429);
    header('Retry-After: ' . $retryAfter);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => false,
        'message' => 'Too many requests. Please wait and try again.',
        'retry_after' => $retryAfter,
    ]);
    exit;
}
