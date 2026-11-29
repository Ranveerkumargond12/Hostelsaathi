<?php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../middleware/auth.php';

requireMethod('POST');
$user = requireAuth();
verifyCsrfToken();

$data = getJsonInput();
$hostelId   = (int) ($data['hostel_id'] ?? 0);
$rating     = (int) ($data['rating'] ?? 0);
$reviewText = sanitizeText($data['review_text'] ?? '');

if ($hostelId <= 0 || $rating < 1 || $rating > 5 || strlen($reviewText) < 5) {
    jsonResponse(['success' => false, 'message' => 'Valid hostel_id, rating (1-5), and review text (min 5 chars) are required.'], 422);
}

$pdo = getDBConnection();

// Only users with an approved booking can submit a verified review
$eligible = $pdo->prepare("SELECT id FROM bookings WHERE user_id = ? AND hostel_id = ? AND booking_status = 'approved' LIMIT 1");
$eligible->execute([$user['id'], $hostelId]);
if (!$eligible->fetch() && $user['role'] !== 'admin') {
    jsonResponse(['success' => false, 'message' => 'Only residents with an approved booking at this hostel can submit a review.'], 403);
}

$stmt = $pdo->prepare("
    INSERT INTO reviews (user_id, hostel_id, rating, review_text)
    VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE rating = VALUES(rating), review_text = VALUES(review_text)
");
$stmt->execute([$user['id'], $hostelId, $rating, $reviewText]);

$hStmt = $pdo->prepare('SELECT owner_id, hostel_name FROM hostels WHERE id = ? LIMIT 1');
$hStmt->execute([$hostelId]);
$hInfo = $hStmt->fetch();
if ($hInfo) {
    createNotification(
        $pdo,
        (int) $hInfo['owner_id'],
        'New Student Review Received',
        "Your hostel '{$hInfo['hostel_name']}' received a {$rating}-star review.",
        [
            'type'       => 'review_received',
            'action_url' => '/owner/manage-hostels',
            'channels'   => ['in_app', 'push'],
        ]
    );
}

jsonResponse(['success' => true, 'message' => 'Review submitted successfully!'], 201);
