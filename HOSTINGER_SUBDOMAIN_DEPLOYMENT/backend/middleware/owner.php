<?php
/**
 * Hostel Owner Authorization Middleware
 */
require_once __DIR__ . '/auth.php';

function requireOwnerOrAdmin(): array
{
    $user = requireAuth();
    if (!in_array($user['role'], ['owner', 'admin'], true)) {
        jsonResponse(['success' => false, 'message' => 'Access denied. Hostel Owner privileges required.'], 403);
    }
    return $user;
}
