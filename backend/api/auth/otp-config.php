<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/otp.php';
require_once __DIR__ . '/../../utils/response.php';

requireMethod('GET');

$pdo = getDBConnection();
jsonResponse([
    'success'       => true,
    'demo_otp_mode' => isDemoOtpMode($pdo),
]);
