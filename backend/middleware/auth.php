<?php
/**
 * Authentication Middleware
 */
require_once __DIR__ . '/../config/database.php';

if (!defined('HS_ADMIN_USER_ID')) {
    define('HS_ADMIN_USER_ID', 1);
}

function isAdminUser(?array $user): bool
{
    return $user !== null
        && (int) ($user['id'] ?? 0) === HS_ADMIN_USER_ID
        && ($user['role'] ?? '') === 'admin';
}

function getCurrentUser(): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    $userId = (int) $_SESSION['user_id'];
    if ($userId <= 0) {
        return null;
    }

    // Re-validate user existence & authoritative role from database
    $pdo = getDBConnection();
    $stmt = $pdo->prepare('SELECT id, role FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $row = $stmt->fetch();

    if (!$row) {
        $_SESSION = [];
        return null;
    }

    $_SESSION['user_role'] = $row['role'];

    return [
        'id'   => (int) $row['id'],
        'role' => $row['role'],
    ];
}

function requireAuth(): array
{
    $user = getCurrentUser();
    if (!$user) {
        jsonResponse(['success' => false, 'message' => 'Authentication required. Please log in.'], 401);
    }
    return $user;
}
