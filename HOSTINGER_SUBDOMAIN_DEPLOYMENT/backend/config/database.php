<?php
/**
 * HostelSaathi Database Configuration (PDO)
 */
require_once __DIR__ . '/env_loader.php';

define('DB_HOST', getenv('HS_DB_HOST') ?: '127.0.0.1');
define('DB_NAME', getenv('HS_DB_NAME') ?: 'u798858760_hostelsaathi');
define('DB_USER', getenv('HS_DB_USER') ?: 'u798858760_hostelsaathi');
define('DB_PASS', getenv('HS_DB_PASS') !== false ? getenv('HS_DB_PASS') : '');
define('DB_CHARSET', 'utf8mb4');

function getDBConnection(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=%s', DB_HOST, DB_NAME, DB_CHARSET);
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        return $pdo;
    } catch (PDOException $e) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'success' => false,
            'message' => 'Database connection failed. Ensure MySQL is running and hostelsaathi database is imported.'
        ]);
        exit;
    }
}
