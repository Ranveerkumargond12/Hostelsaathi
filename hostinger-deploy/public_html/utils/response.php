<?php
/**
 * Shared Response, Validation, CSRF & Upload Helpers
 */

function jsonResponse(array $data, int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function getJsonInput(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function sanitizeText(?string $value): string
{
    return trim(strip_tags((string) $value));
}

function requireMethod(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== strtoupper($method)) {
        jsonResponse(['success' => false, 'message' => "Method not allowed. Expected $method."], 405);
    }
}

function verifyCsrfToken(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf_token'] ?? '');
    if (empty($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], (string) $token)) {
        jsonResponse(['success' => false, 'message' => 'Invalid or missing CSRF token.'], 403);
    }
}

function createNotification(PDO $pdo, int $userId, string $title, string $message, array $options = []): void
{
    require_once dirname(__DIR__) . '/services/NotificationService.php';
    NotificationService::dispatch($pdo, array_merge($options, [
        'user_id' => $userId,
        'title'   => $title,
        'message' => $message,
    ]));
}

function slugify(string $text): string
{
    $text = strtolower(trim($text));
    $text = preg_replace('/[^a-z0-9]+/', '-', $text);
    $text = trim($text, '-');
    return $text ?: 'hostel-' . time();
}

function validateAndSaveImage(array $file, string $subDir = 'hostels'): string
{
    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new RuntimeException('File upload failed with error code ' . $file['error']);
    }

    $maxBytes = 5 * 1024 * 1024; // 5MB
    if ($file['size'] > $maxBytes) {
        throw new RuntimeException('Image exceeds 5MB size limit.');
    }

    $allowedMime = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    if (!isset($allowedMime[$mime])) {
        throw new RuntimeException('Invalid image format. Only JPG, PNG, and WEBP are allowed.');
    }

    $ext = $allowedMime[$mime];
    $uploadDir = dirname(__DIR__) . '/uploads/' . $subDir;
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $filename = bin2hex(random_bytes(12)) . '.' . $ext;
    $targetPath = $uploadDir . '/' . $filename;

    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        throw new RuntimeException('Unable to save uploaded image.');
    }

    return '/uploads/' . $subDir . '/' . $filename;
}
