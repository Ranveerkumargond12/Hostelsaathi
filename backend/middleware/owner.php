<?php
/**
 * Hostel Owner Authorization Middleware
 */
require_once __DIR__ . '/auth.php';

function requireOwnerOrAdmin(): array
{
    $user = requireAuth();
    if ($user['role'] !== 'owner' && !isAdminUser($user)) {
        jsonResponse(['success' => false, 'message' => 'Access denied. Hostel Owner privileges required.'], 403);
    }
    return $user;
}
