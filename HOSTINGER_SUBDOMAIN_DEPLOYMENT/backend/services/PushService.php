<?php
/**
 * Pure PHP Web Push Service (RFC 8292 VAPID + RFC 8291 aes128gcm)
 * Handles expired subscriptions (HTTP 404/410) and logs delivery status.
 */
class PushService
{
    public static function getConfig(): array
    {
        return [
            'public_key'  => trim((string) (getenv('VAPID_PUBLIC_KEY') ?: '')),
            'private_key' => trim((string) (getenv('VAPID_PRIVATE_KEY') ?: '')),
            'subject'     => trim((string) (getenv('VAPID_SUBJECT') ?: 'mailto:support@hostelsaathi.in')),
        ];
    }

    public static function isConfigured(): bool
    {
        $cfg = self::getConfig();
        return $cfg['public_key'] !== '' && $cfg['private_key'] !== '';
    }

    public static function sendToUser(
        PDO $pdo,
        ?int $notificationId,
        int $userId,
        string $title,
        string $message,
        string $actionUrl = '/notifications'
    ): array {
        $stmt = $pdo->prepare('SELECT * FROM push_subscriptions WHERE user_id = ? AND is_active = 1');
        $stmt->execute([$userId]);
        $subs = $stmt->fetchAll();

        if (empty($subs)) {
            return ['status' => 'skipped', 'reason' => 'No active push subscriptions'];
        }

        if (!self::isConfigured()) {
            self::logDelivery($pdo, $notificationId, $userId, 'push_subscriptions:' . count($subs), $title, 'skipped', 1, 'VAPID keys not configured');
            return ['status' => 'skipped', 'reason' => 'VAPID not configured'];
        }

        $payload = json_encode([
            'title' => $title,
            'body'  => $message,
            'url'   => $actionUrl,
            'tag'   => 'hs-notif-' . ($notificationId ?? time()),
        ], JSON_UNESCAPED_UNICODE);

        $sent = 0;
        $failed = 0;
        foreach ($subs as $sub) {
            try {
                $code = self::sendSingle($sub, $payload);
                if ($code >= 200 && $code < 300) {
                    $sent++;
                    $pdo->prepare('UPDATE push_subscriptions SET last_used_at = NOW() WHERE id = ?')->execute([(int) $sub['id']]);
                    self::logDelivery($pdo, $notificationId, $userId, substr($sub['endpoint'], 0, 180), $title, 'sent', 1, null);
                } elseif (in_array($code, [404, 410], true)) {
                    $failed++;
                    $pdo->prepare('UPDATE push_subscriptions SET is_active = 0 WHERE id = ?')->execute([(int) $sub['id']]);
                    self::logDelivery($pdo, $notificationId, $userId, substr($sub['endpoint'], 0, 180), $title, 'failed', 1, "Subscription expired (HTTP {$code})");
                } else {
                    $failed++;
                    self::logDelivery($pdo, $notificationId, $userId, substr($sub['endpoint'], 0, 180), $title, 'failed', 1, "Push endpoint returned HTTP {$code}");
                }
            } catch (Throwable $e) {
                $failed++;
                error_log('Push send error: ' . $e->getMessage());
                self::logDelivery($pdo, $notificationId, $userId, substr($sub['endpoint'], 0, 180), $title, 'failed', 1, $e->getMessage());
            }
        }

        return ['status' => $sent > 0 ? 'sent' : 'failed', 'sent' => $sent, 'failed' => $failed];
    }

    private static function sendSingle(array $sub, string $payload): int
    {
        $cfg = self::getConfig();
        $endpoint = $sub['endpoint'];
        $parsed = parse_url($endpoint);
        $audience = ($parsed['scheme'] ?? 'https') . '://' . ($parsed['host'] ?? '');

        $jwt = self::createVapidJwt($audience, $cfg['subject'], $cfg['public_key'], $cfg['private_key']);
        $encrypted = self::encryptPayload($payload, $sub['p256dh'], $sub['auth_key']);

        $ch = curl_init($endpoint);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $encrypted,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 10,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/octet-stream',
                'Content-Encoding: aes128gcm',
                'TTL: 86400',
                'Authorization: vapid t=' . $jwt . ', k=' . $cfg['public_key'],
            ],
        ]);
        curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($status === 0 && $err) {
            throw new RuntimeException("cURL push error: {$err}");
        }
        return $status;
    }

    private static function encryptPayload(string $payload, string $userPubB64, string $userAuthB64): string
    {
        $userPub  = self::b64UrlDecode($userPubB64);
        $userAuth = self::b64UrlDecode($userAuthB64);
        $salt     = random_bytes(16);

        $localKey = openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]);
        $details  = openssl_pkey_get_details($localKey);
        $localPub = "\x04" . str_pad($details['ec']['x'], 32, "\x00", STR_PAD_LEFT) . str_pad($details['ec']['y'], 32, "\x00", STR_PAD_LEFT);

        $peerPem  = self::rawPublicKeyToPem($userPub);
        $peerKey  = openssl_pkey_get_public($peerPem);
        $shared   = openssl_pkey_derive($peerKey, $localKey, 32);
        if ($shared === false) {
            throw new RuntimeException('ECDH key derivation failed.');
        }

        $prkKey = hash_hmac('sha256', $shared, $userAuth, true);
        $ikm    = self::hkdfExpand($prkKey, "WebPush: info\x00" . $userPub . $localPub, 32);
        $prk    = hash_hmac('sha256', $ikm, $salt, true);
        $cek    = self::hkdfExpand($prk, "Content-Encoding: aes128gcm\x00", 16);
        $nonce  = self::hkdfExpand($prk, "Content-Encoding: nonce\x00", 12);

        $tag = '';
        $ciphertext = openssl_encrypt($payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag, '', 16);
        if ($ciphertext === false) {
            throw new RuntimeException('AES-128-GCM encryption failed.');
        }

        $header = $salt . pack('N', 4096) . chr(strlen($localPub)) . $localPub;
        return $header . $ciphertext . $tag;
    }

    private static function createVapidJwt(string $audience, string $subject, string $pubB64, string $privB64): string
    {
        $header  = self::b64UrlEncode(json_encode(['typ' => 'JWT', 'alg' => 'ES256']));
        $claims  = self::b64UrlEncode(json_encode(['aud' => $audience, 'exp' => time() + 43200, 'sub' => $subject]));
        $input   = $header . '.' . $claims;

        $pem = self::rawEcPrivateKeyToPem(self::b64UrlDecode($privB64), self::b64UrlDecode($pubB64));
        $sig = '';
        if (!openssl_sign($input, $sig, $pem, OPENSSL_ALGO_SHA256)) {
            throw new RuntimeException('VAPID JWT signing failed.');
        }
        return $input . '.' . self::b64UrlEncode(self::derToRawEcdsa($sig));
    }

    private static function hkdfExpand(string $prk, string $info, int $length): string
    {
        return substr(hash_hmac('sha256', $info . "\x01", $prk, true), 0, $length);
    }

    private static function b64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function b64UrlDecode(string $data): string
    {
        $pad = strlen($data) % 4;
        if ($pad) {
            $data .= str_repeat('=', 4 - $pad);
        }
        return base64_decode(strtr($data, '-_', '+/')) ?: '';
    }

    private static function rawPublicKeyToPem(string $raw65): string
    {
        $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $raw65;
        return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
    }

    private static function rawEcPrivateKeyToPem(string $priv32, string $pub65): string
    {
        $der = hex2bin('30770201010420') . $priv32 . hex2bin('a00a06082a8648ce3d030107a144034200') . $pub65;
        return "-----BEGIN EC PRIVATE KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END EC PRIVATE KEY-----\n";
    }

    private static function derToRawEcdsa(string $der): string
    {
        $offset = 2;
        if (ord($der[$offset++]) !== 0x02) {
            return str_pad('', 64, "\x00");
        }
        $rLen = ord($der[$offset++]);
        $r = substr($der, $offset, $rLen);
        $offset += $rLen;
        if (ord($der[$offset++]) !== 0x02) {
            return str_pad('', 64, "\x00");
        }
        $sLen = ord($der[$offset++]);
        $s = substr($der, $offset, $sLen);
        return str_pad(ltrim($r, "\x00"), 32, "\x00", STR_PAD_LEFT) . str_pad(ltrim($s, "\x00"), 32, "\x00", STR_PAD_LEFT);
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
                VALUES (?, ?, 'push', ?, ?, ?, ?, ?)
            ");
            $stmt->execute([$notificationId, $userId, $recipient, mb_substr($subject, 0, 200), $status, $attempts, $error]);
        } catch (Throwable $e) {
            error_log('Push delivery log error: ' . $e->getMessage());
        }
    }
}
