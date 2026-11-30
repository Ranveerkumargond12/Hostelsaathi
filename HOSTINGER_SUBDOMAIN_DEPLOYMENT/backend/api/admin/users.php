<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/admin.php';

$admin = requireAdmin();
$pdo = getDBConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $users = $pdo->query('SELECT id, full_name, email, phone, role, preferred_language, created_at FROM users ORDER BY created_at DESC')->fetchAll();
    jsonResponse(['success' => true, 'users' => $users]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifyCsrfToken();
    $data = getJsonInput();
    $action = sanitizeText($data['action'] ?? '');
    $userId = (int) ($data['user_id'] ?? 0);

    if ($userId <= 0 || $userId === $admin['id']) {
        jsonResponse(['success' => false, 'message' => 'Cannot modify your own admin account here.'], 422);
    }

    if ($action === 'delete') {
        $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([$userId]);
        jsonResponse(['success' => true, 'message' => 'User removed.']);
    }
    if ($action === 'role') {
        $role = sanitizeText($data['role'] ?? 'student');
        if (!in_array($role, ['student', 'professional', 'owner', 'admin'], true)) {
            jsonResponse(['success' => false, 'message' => 'Invalid role.'], 422);
        }
        if ($role === 'admin' && $userId !== HS_ADMIN_USER_ID) {
            jsonResponse(['success' => false, 'message' => 'Only the fixed administrator account may have admin access.'], 422);
        }
        $pdo->prepare('UPDATE users SET role = ? WHERE id = ?')->execute([$role, $userId]);
        jsonResponse(['success' => true, 'message' => 'User role updated.']);
    }
}

jsonResponse(['success' => false, 'message' => 'Unsupported request.'], 405);
