<?php
require_once __DIR__ . '/EmailService.php';
require_once __DIR__ . '/PushService.php';
require_once __DIR__ . '/WhatsAppService.php';

/**
 * Unified Notification Dispatcher
 * Handles in-app persistence, deduplication, email, browser push, and WhatsApp.
 * Failures in any channel are logged and never bubble up to break core transactions.
 */
class NotificationService
{
    public static function dispatch(PDO $pdo, array $params): ?int
    {
        $userId = (int) ($params['user_id'] ?? 0);
        $title  = trim((string) ($params['title'] ?? ''));
        $msg    = trim((string) ($params['message'] ?? ''));

        if ($userId <= 0 || $title === '' || $msg === '') {
            return null;
        }

        $type      = substr(trim((string) ($params['type'] ?? 'general')), 0, 50) ?: 'general';
        $bookingId = !empty($params['booking_id']) ? (int) $params['booking_id'] : null;
        $paymentId = !empty($params['payment_id']) ? (int) $params['payment_id'] : null;
        $actionUrl = !empty($params['action_url']) ? substr(trim((string) $params['action_url']), 0, 255) : self::defaultActionUrl($type);
        $dedupKey  = !empty($params['dedup_key']) ? substr(trim((string) $params['dedup_key']), 0, 120) : null;
        $channels  = $params['channels'] ?? ['in_app', 'push'];

        $notificationId = null;

        try {
            if ($dedupKey !== null) {
                $chk = $pdo->prepare('SELECT id FROM notifications WHERE user_id = ? AND dedup_key = ? LIMIT 1');
                $chk->execute([$userId, $dedupKey]);
                if ($chk->fetchColumn()) {
                    return null; // Duplicate notification prevented
                }
            }

            $ins = $pdo->prepare("
                INSERT INTO notifications
                (user_id, notification_type, title, message, related_booking_id, related_payment_id, action_url, dedup_key)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $ins->execute([
                $userId,
                $type,
                mb_substr($title, 0, 160),
                $msg,
                $bookingId,
                $paymentId,
                $actionUrl,
                $dedupKey,
            ]);
            $notificationId = (int) $pdo->lastInsertId();

            self::logInApp($pdo, $notificationId, $userId, $title, 'sent');
        } catch (Throwable $e) {
            error_log('In-app notification error: ' . $e->getMessage());
            return null;
        }

        // Fetch user contact info only if external channels are requested
        $needsUser = in_array('email', $channels, true) || in_array('whatsapp', $channels, true);
        $userRow = null;
        if ($needsUser) {
            try {
                $uStmt = $pdo->prepare('SELECT full_name, email, phone FROM users WHERE id = ? LIMIT 1');
                $uStmt->execute([$userId]);
                $userRow = $uStmt->fetch() ?: null;
            } catch (Throwable $e) {
                error_log('Notification user lookup error: ' . $e->getMessage());
            }
        }

        if (in_array('push', $channels, true)) {
            try {
                PushService::sendToUser($pdo, $notificationId, $userId, $title, $msg, $actionUrl ?: '/notifications');
            } catch (Throwable $e) {
                error_log('Push dispatch error: ' . $e->getMessage());
            }
        }

        if (in_array('email', $channels, true) && $userRow && !empty($userRow['email'])) {
            try {
                $emailTemplate = (string) ($params['email_template'] ?? 'default');
                $emailVars = array_merge([
                    'name'       => $userRow['full_name'] ?? 'User',
                    'title'      => $title,
                    'message'    => $msg,
                    'booking_id' => $bookingId ? (string) $bookingId : '',
                    'action_url' => $actionUrl ?: '/notifications',
                ], $params['email_vars'] ?? []);

                EmailService::sendTemplate($pdo, $notificationId, $userId, $userRow['email'], $emailTemplate, $emailVars);
            } catch (Throwable $e) {
                error_log('Email dispatch error: ' . $e->getMessage());
            }
        }

        if (in_array('whatsapp', $channels, true) && $userRow && !empty($userRow['phone'])) {
            try {
                $waTemplate = (string) ($params['whatsapp_template'] ?? 'booking_status_update');
                $waParams   = $params['whatsapp_params'] ?? [$userRow['full_name'] ?? 'User', $title];
                WhatsAppService::sendTemplate($pdo, $notificationId, $userId, $userRow['phone'], $waTemplate, $waParams);
            } catch (Throwable $e) {
                error_log('WhatsApp dispatch error: ' . $e->getMessage());
            }
        }

        return $notificationId;
    }

    public static function notifyAdmins(PDO $pdo, string $type, string $title, string $message, array $extra = []): void
    {
        try {
            $admins = $pdo->query("SELECT id FROM users WHERE role = 'admin'")->fetchAll();
            foreach ($admins as $adm) {
                self::dispatch($pdo, array_merge($extra, [
                    'user_id'    => (int) $adm['id'],
                    'type'       => $type,
                    'title'      => $title,
                    'message'    => $message,
                    'action_url' => $extra['action_url'] ?? '/admin',
                    'channels'   => $extra['channels'] ?? ['in_app', 'push'],
                ]));
            }
        } catch (Throwable $e) {
            error_log('Notify admins error: ' . $e->getMessage());
        }
    }

    private static function defaultActionUrl(string $type): string
    {
        return match ($type) {
            'booking_submitted', 'booking_approved', 'booking_rejected', 'booking_cancelled',
            'payment_success', 'payment_failed', 'refund_initiated', 'refund_completed' => '/my-bookings',
            'new_booking_request', 'owner_payment_received' => '/owner/booking-requests',
            'hostel_approved', 'hostel_rejected' => '/owner/manage-hostels',
            'payout_processed' => '/owner',
            'review_received' => '/owner/manage-hostels',
            'new_user_registered', 'new_hostel_submitted', 'admin_booking_alert',
            'admin_payment_received', 'admin_payment_failed', 'admin_refund_request' => '/admin',
            default => '/notifications',
        };
    }

    private static function logInApp(PDO $pdo, int $notificationId, int $userId, string $title, string $status): void
    {
        try {
            $stmt = $pdo->prepare("
                INSERT INTO notification_delivery_logs
                (notification_id, user_id, channel, recipient, subject, status, attempts)
                VALUES (?, ?, 'in_app', ?, ?, ?, 1)
            ");
            $stmt->execute([$notificationId, $userId, 'user:' . $userId, mb_substr($title, 0, 200), $status]);
        } catch (Throwable $e) {
            error_log('In-app delivery log error: ' . $e->getMessage());
        }
    }
}
