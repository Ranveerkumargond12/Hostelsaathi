<?php
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../middleware/rate_limit.php';

requireMethod('POST');

// Rate limit: 3 contact submissions per 5 minutes per IP
rateLimitOrDeny('contact', 3, 300);

$data = getJsonInput();

$name    = sanitizeText($data['name'] ?? '');
$email   = strtolower(sanitizeText($data['email'] ?? ''));
$subject = sanitizeText($data['subject'] ?? '');
$message = sanitizeText($data['message'] ?? '');

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $subject === '' || strlen($message) < 10) {
    jsonResponse(['success' => false, 'message' => 'Please fill in all fields with a valid email and message (min 10 chars).'], 422);
}

$pdo = getDBConnection();
$stmt = $pdo->prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)');
$stmt->execute([$name, $email, $subject, $message]);

jsonResponse(['success' => true, 'message' => 'Thank you for contacting HostelSaathi! Our team will respond shortly.'], 201);
