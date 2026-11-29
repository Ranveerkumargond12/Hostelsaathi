<?php
/**
 * Authentication Middleware
 */

function getCurrentUser(): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    return [
        'id'   => (int) $_SESSION['user_id'],
        'role' => $_SESSION['user_role'] ?? 'student',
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
