<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../utils/response.php';

jsonResponse([
    'success'    => true,
    'csrf_token' => $_SESSION['csrf_token'],
]);
