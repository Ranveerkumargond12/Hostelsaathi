<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/razorpay.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/admin.php';
require_once __DIR__ . '/../../services/NotificationService.php';

$admin = requireAdmin();
$pdo   = getDBConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $channelStats = $pdo->query("
        SELECT channel, status, COUNT(*) AS cnt
        FROM notification_delivery_logs
        GROUP BY channel, status
    ")->fetchAll();

    $summary = [
        'total_notifications' => (int) $pdo->query('SELECT COUNT(*) FROM notifications')->fetchColumn(),
        'unread_notifications'=> (int) $pdo->query('SELECT COUNT(*) FROM notifications WHERE is_read = 0')->fetchColumn(),
        'active_push_subs'    => (int) $pdo->query('SELECT COUNT(*) FROM push_subscriptions WHERE is_active = 1')->fetchColumn(),
        'email_sent'          => 0,
        'email_failed'        => 0,
        'email_skipped'       => 0,
        'push_sent'           => 0,
        'push_failed'         => 0,
        'whatsapp_sent'       => 0,
        'whatsapp_failed'     => 0,
    ];
    foreach ($channelStats as $row) {
        $key = $row['channel'] . '_' . $row['status'];
        if (isset($summary[$key])) {
            $summary[$key] = (int) $row['cnt'];
        }
    }

    $failedLogs = $pdo->query("
        SELECT l.*, u.full_name, u.email
        FROM notification_delivery_logs l
        LEFT JOIN users u ON u.id = l.user_id
        WHERE l.status = 'failed'
        ORDER BY l.created_at DESC
        LIMIT 30
    ")->fetchAll();

    $announcements = $pdo->query("
        SELECT a.*, u.full_name AS admin_name
        FROM notification_announcements a
        JOIN users u ON u.id = a.admin_id
        ORDER BY a.created_at DESC
        LIMIT 20
    ")->fetchAll();

    $users = $pdo->query("
        SELECT id, full_name, email, role
        FROM users
        ORDER BY role ASC, full_name ASC
    ")->fetchAll();

    jsonResponse([
        'success'       => true,
        'summary'       => $summary,
        'failed_logs'   => $failedLogs,
        'announcements' => $announcements,
        'users'         => $users,
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifyCsrfToken();
    $data = getJsonInput();

    $audience = sanitizeText($data['audience'] ?? 'all');
    $title    = sanitizeText($data['title'] ?? '');
    $message  = sanitizeText($data['message'] ?? '');
    $sendEmail = !empty($data['send_email']);
    $selectedIds = is_array($data['user_ids'] ?? null) ? array_map('intval', $data['user_ids']) : [];

    if (!in_array($audience, ['students', 'owners', 'selected', 'all'], true)) {
        jsonResponse(['success' => false, 'message' => 'Invalid target audience.'], 422);
    }
    if (strlen($title) < 3 || strlen($message) < 5) {
        jsonResponse(['success' => false, 'message' => 'Title (min 3 chars) and message (min 5 chars) are required.'], 422);
    }

    // Rate limiting: max 10 announcements per admin per hour
    $rateStmt = $pdo->prepare('SELECT COUNT(*) FROM notification_announcements WHERE admin_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)');
    $rateStmt->execute([$admin['id']]);
    if ((int) $rateStmt->fetchColumn() >= 10) {
        jsonResponse(['success' => false, 'message' => 'Rate limit exceeded. Max 10 announcements per hour.'], 429);
    }

    $targetUsers = [];
    if ($audience === 'students') {
        $targetUsers = $pdo->query("SELECT id FROM users WHERE role IN ('student', 'professional')")->fetchAll(PDO::FETCH_COLUMN);
    } elseif ($audience === 'owners') {
        $targetUsers = $pdo->query("SELECT id FROM users WHERE role = 'owner'")->fetchAll(PDO::FETCH_COLUMN);
    } elseif ($audience === 'all') {
        $targetUsers = $pdo->query("SELECT id FROM users WHERE role != 'admin'")->fetchAll(PDO::FETCH_COLUMN);
    } else {
        $selectedIds = array_values(array_filter(array_unique($selectedIds), static fn (int $id): bool => $id > 0));
        if (empty($selectedIds)) {
            jsonResponse(['success' => false, 'message' => 'Please select at least one user.'], 422);
        }
        $ph = implode(',', array_fill(0, count($selectedIds), '?'));
        $uStmt = $pdo->prepare("SELECT id FROM users WHERE id IN ({$ph})");
        $uStmt->execute($selectedIds);
        $targetUsers = $uStmt->fetchAll(PDO::FETCH_COLUMN);
    }

    $channels = $sendEmail ? ['in_app', 'push', 'email'] : ['in_app', 'push'];
    $sentCount = 0;
    $batchKey = bin2hex(random_bytes(6));

    foreach ($targetUsers as $uid) {
        $id = NotificationService::dispatch($pdo, [
            'user_id'    => (int) $uid,
            'type'       => 'announcement',
            'title'      => $title,
            'message'    => $message,
            'action_url' => '/notifications',
            'dedup_key'  => "ann_{$batchKey}_{$uid}",
            'channels'   => $channels,
        ]);
        if ($id !== null) {
            $sentCount++;
        }
    }

    $ins = $pdo->prepare('INSERT INTO notification_announcements (admin_id, target_audience, title, message, recipient_count) VALUES (?, ?, ?, ?, ?)');
    $ins->execute([$admin['id'], $audience, $title, $message, $sentCount]);
    $annId = (int) $pdo->lastInsertId();

    logPaymentAudit($pdo, $admin['id'], 'ADMIN_ANNOUNCEMENT_SENT', 'announcement', $annId, [
        'audience'        => $audience,
        'recipient_count' => $sentCount,
        'send_email'      => $sendEmail,
    ]);

    jsonResponse([
        'success'         => true,
        'message'         => "Announcement sent to {$sentCount} user(s).",
        'recipient_count' => $sentCount,
        'announcement_id' => $annId,
    ], 201);
}

jsonResponse(['success' => false, 'message' => 'Method not allowed.'], 405);
