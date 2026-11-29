<?php
require_once __DIR__ . '/../templates/email_templates.php';

/**
 * Pure PHP SMTP Email Service with retry handling and delivery status logging.
 * Reads all credentials from environment variables; never hardcodes passwords.
 */
class EmailService
{
    public static function getConfig(): array
    {
        return [
            'host'       => trim((string) (getenv('SMTP_HOST') ?: '')),
            'port'       => (int) (getenv('SMTP_PORT') ?: 587),
            'user'       => trim((string) (getenv('SMTP_USER') ?: '')),
            'pass'       => (string) (getenv('SMTP_PASS') ?: ''),
            'encryption' => strtolower(trim((string) (getenv('SMTP_ENCRYPTION') ?: 'tls'))),
            'from_email' => trim((string) (getenv('SMTP_FROM_EMAIL') ?: 'no-reply@hostelsaathi.in')),
            'from_name'  => trim((string) (getenv('SMTP_FROM_NAME') ?: 'HostelSaathi')),
        ];
    }

    public static function isConfigured(): bool
    {
        $cfg = self::getConfig();
        return $cfg['host'] !== '' && $cfg['port'] > 0 && $cfg['from_email'] !== '';
    }

    public static function sendTemplate(
        PDO $pdo,
        ?int $notificationId,
        int $userId,
        string $toEmail,
        string $templateKey,
        array $vars = []
    ): array {
        $tpl = buildEmailTemplate($templateKey, $vars);
        $subject = $tpl['subject'];
        $html    = $tpl['html'];

        if (!filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
            self::logDelivery($pdo, $notificationId, $userId, $toEmail, $subject, 'skipped', 1, 'Invalid recipient email address');
            return ['status' => 'skipped', 'reason' => 'Invalid email'];
        }

        if (!self::isConfigured()) {
            self::logDelivery($pdo, $notificationId, $userId, $toEmail, $subject, 'skipped', 1, 'SMTP not configured in environment');
            return ['status' => 'skipped', 'reason' => 'SMTP not configured'];
        }

        $maxAttempts = 2;
        $lastError = '';
        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            try {
                self::sendViaSmtp(self::getConfig(), $toEmail, $subject, $html);
                self::logDelivery($pdo, $notificationId, $userId, $toEmail, $subject, 'sent', $attempt, null);
                return ['status' => 'sent', 'attempts' => $attempt];
            } catch (Throwable $e) {
                $lastError = $e->getMessage();
                error_log("EmailService attempt {$attempt} failed for {$toEmail}: {$lastError}");
                if ($attempt < $maxAttempts) {
                    usleep(200000);
                }
            }
        }

        self::logDelivery($pdo, $notificationId, $userId, $toEmail, $subject, 'failed', $maxAttempts, $lastError);
        return ['status' => 'failed', 'error' => $lastError];
    }

    private static function sendViaSmtp(array $cfg, string $toEmail, string $subject, string $htmlBody): void
    {
        $protocol = ($cfg['encryption'] === 'ssl') ? 'ssl://' : 'tcp://';
        $sock = @stream_socket_client($protocol . $cfg['host'] . ':' . $cfg['port'], $errno, $errstr, 10);
        if (!$sock) {
            throw new RuntimeException("SMTP connect failed ({$errno}): {$errstr}");
        }
        stream_set_timeout($sock, 10);

        $read = static function () use ($sock): string {
            $data = '';
            while ($line = fgets($sock, 515)) {
                $data .= $line;
                if (isset($line[3]) && $line[3] === ' ') {
                    break;
                }
            }
            return $data;
        };

        $cmd = static function (string $command, array $expectCodes) use ($sock, $read): string {
            fwrite($sock, $command . "\r\n");
            $resp = $read();
            $code = (int) substr($resp, 0, 3);
            if (!in_array($code, $expectCodes, true)) {
                throw new RuntimeException("SMTP error on '{$command}': {$resp}");
            }
            return $resp;
        };

        try {
            $greet = $read();
            if ((int) substr($greet, 0, 3) !== 220) {
                throw new RuntimeException("SMTP greeting failed: {$greet}");
            }
            $cmd('EHLO hostelsaathi.local', [250]);

            if ($cfg['encryption'] === 'tls') {
                $cmd('STARTTLS', [220]);
                if (!stream_socket_enable_crypto($sock, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                    throw new RuntimeException('SMTP STARTTLS negotiation failed.');
                }
                $cmd('EHLO hostelsaathi.local', [250]);
            }

            if ($cfg['user'] !== '' && $cfg['pass'] !== '') {
                $cmd('AUTH LOGIN', [334]);
                $cmd(base64_encode($cfg['user']), [334]);
                $cmd(base64_encode($cfg['pass']), [235]);
            }

            $cmd('MAIL FROM:<' . $cfg['from_email'] . '>', [250]);
            $cmd('RCPT TO:<' . $toEmail . '>', [250, 251]);
            $cmd('DATA', [354]);

            $headers = [
                'From: ' . $cfg['from_name'] . ' <' . $cfg['from_email'] . '>',
                'To: <' . $toEmail . '>',
                'Subject: =?UTF-8?B?' . base64_encode($subject) . '?=',
                'MIME-Version: 1.0',
                'Content-Type: text/html; charset=UTF-8',
                'Content-Transfer-Encoding: base64',
            ];
            $payload = implode("\r\n", $headers) . "\r\n\r\n" . chunk_split(base64_encode($htmlBody)) . "\r\n.";
            $cmd($payload, [250]);
            $cmd('QUIT', [221]);
        } finally {
            fclose($sock);
        }
    }

    private static function logDelivery(
        PDO $pdo,
        ?int $notificationId,
        int $userId,
        string $recipient,
        string $subject,
        string $status,
        int $attempts,
        ?string $error
    ): void {
        try {
            $stmt = $pdo->prepare("
                INSERT INTO notification_delivery_logs
                (notification_id, user_id, channel, recipient, subject, status, attempts, error_message)
                VALUES (?, ?, 'email', ?, ?, ?, ?, ?)
            ");
            $stmt->execute([$notificationId, $userId, $recipient, mb_substr($subject, 0, 200), $status, $attempts, $error]);
        } catch (Throwable $e) {
            error_log('Email delivery log error: ' . $e->getMessage());
        }
    }
}
