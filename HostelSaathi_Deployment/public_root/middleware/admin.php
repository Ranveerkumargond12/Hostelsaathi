<?php
/**
 * Admin Authorization Middleware
 */
require_once __DIR__ . '/auth.php';

function requireAdmin(): array
{
    $user = requireAuth();
    if ($user['role'] !== 'admin') {
        jsonResponse(['success' => false, 'message' => 'Access denied. Admin privileges required.'], 403);
    }
    return $user;
}
