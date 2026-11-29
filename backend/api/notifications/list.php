<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('GET');
$user = requireAuth();

$page       = max(1, (int) ($_GET['page'] ?? 1));
$limit      = max(1, min(50, (int) ($_GET['limit'] ?? 20)));
$offset     = ($page - 1) * $limit;
$typeFilter = sanitizeText($_GET['type'] ?? '');
$unreadOnly = (int) ($_GET['unread_only'] ?? 0) === 1;

$pdo = getDBConnection();

$where = ['user_id = ?'];
$params = [$user['id']];

if ($typeFilter !== '' && $typeFilter !== 'all') {
    $where[] = 'notification_type = ?';
    $params[] = $typeFilter;
}
if ($unreadOnly) {
    $where[] = 'is_read = 0';
}

$whereSql = implode(' AND ', $where);

$countStmt = $pdo->prepare("SELECT COUNT(*) FROM notifications WHERE {$whereSql}");
$countStmt->execute($params);
$total = (int) $countStmt->fetchColumn();

$unreadStmt = $pdo->prepare('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0');
$unreadStmt->execute([$user['id']]);
$unreadCount = (int) $unreadStmt->fetchColumn();

$sql = "SELECT * FROM notifications WHERE {$whereSql} ORDER BY created_at DESC, id DESC LIMIT {$limit} OFFSET {$offset}";
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$notifications = $stmt->fetchAll();

jsonResponse([
    'success'       => true,
    'unread_count'  => $unreadCount,
    'total'         => $total,
    'page'          => $page,
    'limit'         => $limit,
    'total_pages'   => max(1, (int) ceil($total / $limit)),
    'notifications' => $notifications,
]);
