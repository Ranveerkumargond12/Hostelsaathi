<?php
/**
 * WhatsApp Business Cloud API Integration (Official Meta Graph API)
 * Uses approved template messages; safely skips when credentials are unavailable.
 */
class WhatsAppService
{
    public static function getConfig(): array
    {
        return [
            'enabled'         => filter_var(getenv('WHATSAPP_ENABLED') ?: 'false', FILTER_VALIDATE_BOOLEAN),
            'access_token'    => trim((string) (getenv('WHATSAPP_ACCESS_TOKEN') ?: '')),
            'phone_number_id' => trim((string) (getenv('WHATSAPP_PHONE_NUMBER_ID') ?: '')),
            'api_version'     => trim((string) (getenv('WHATSAPP_API_VERSION') ?: 'v20.0')),
        ];
    }

    public static function isConfigured(): bool
    {
        $cfg = self::getConfig();
        return $cfg['enabled'] && $cfg['access_token'] !== '' && $cfg['phone_number_id'] !== '';
    }

    public static function sendTemplate(
        PDO $pdo,
        ?int $notificationId,
        int $userId,
        string $phone,
        string $templateName,
        array $bodyParams = []
    ): array {
        $normalizedPhone = self::normalizeIndianPhone($phone);
        if ($normalizedPhone === '') {
            self::logDelivery($pdo, $notificationId, $userId, $phone, $templateName, 'skipped', 1, 'Invalid phone number');
            return ['status' => 'skipped', 'reason' => 'Invalid phone'];
        }

        if (!self::isConfigured()) {
            self::logDelivery($pdo, $notificationId, $userId, $normalizedPhone, $templateName, 'skipped', 1, 'WhatsApp Cloud API not enabled/configured');
            return ['status' => 'skipped', 'reason' => 'WhatsApp not configured'];
        }

        $cfg = self::getConfig();
        $url = "https://graph.facebook.com/{$cfg['api_version']}/{$cfg['phone_number_id']}/messages";
        $components = [];
        if (!empty($bodyParams)) {
            $components[] = [
                'type'       => 'body',
                'parameters' => array_map(static fn ($v): array => ['type' => 'text', 'text' => (string) $v], $bodyParams),
            ];
        }

        $payload = json_encode([
            'messaging_product' => 'whatsapp',
            'to'                => $normalizedPhone,
            'type'              => 'template',
            'template'          => [
                'name'       => $templateName,
                'language'   => ['code' => 'en'],
                'components' => $components,
            ],
        ]);

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 10,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                'Authorization: Bearer ' . $cfg['access_token'],
            ],
        ]);
        $resp = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err  = curl_error($ch);
        curl_close($ch);

        if ($code >= 200 && $code < 300) {
            self::logDelivery($pdo, $notificationId, $userId, $normalizedPhone, $templateName, 'sent', 1, null);
            return ['status' => 'sent'];
        }

        $errorMsg = $err ?: "HTTP {$code}: " . substr((string) $resp, 0, 250);
        self::logDelivery($pdo, $notificationId, $userId, $normalizedPhone, $templateName, 'failed', 1, $errorMsg);
        return ['status' => 'failed', 'error' => $errorMsg];
    }

    private static function normalizeIndianPhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone);
        if (strlen($digits) === 10) {
            return '91' . $digits;
        }
        if (strlen($digits) >= 11 && strlen($digits) <= 15) {
            return $digits;
        }
        return '';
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
                VALUES (?, ?, 'whatsapp', ?, ?, ?, ?, ?)
            ");
            $stmt->execute([$notificationId, $userId, $recipient, mb_substr($subject, 0, 200), $status, $attempts, $error]);
        } catch (Throwable $e) {
            error_log('WhatsApp delivery log error: ' . $e->getMessage());
        }
    }
}
