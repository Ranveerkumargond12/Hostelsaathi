<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../utils/response.php';

jsonResponse([
    'success' => true,
    'app'     => 'HostelSaathi REST API',
    'tagline' => 'Find Your Home Away From Home',
    'version' => '1.0.0',
]);
