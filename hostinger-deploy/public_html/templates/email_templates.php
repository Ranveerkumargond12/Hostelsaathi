<?php
/**
 * HTML Email Templates for HostelSaathi
 * All dynamic values are escaped via htmlspecialchars before rendering.
 */

function renderEmailLayout(string $title, string $bodyHtml, ?string $ctaUrl = null, string $ctaLabel = 'Open HostelSaathi'): string
{
    $safeTitle = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
    $baseUrl   = rtrim((string) (getenv('FRONTEND_URL') ?: 'http://localhost:5173'), '/');
    $ctaHtml   = '';
    if ($ctaUrl) {
        $fullUrl = str_starts_with($ctaUrl, 'http') ? $ctaUrl : $baseUrl . $ctaUrl;
        $safeUrl = htmlspecialchars($fullUrl, ENT_QUOTES, 'UTF-8');
        $safeCta = htmlspecialchars($ctaLabel, ENT_QUOTES, 'UTF-8');
        $ctaHtml = "<p style=\"margin:24px 0;\"><a href=\"{$safeUrl}\" style=\"display:inline-block;padding:12px 24px;background:#FF4B2B;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;font-size:14px;\">{$safeCta}</a></p>";
    }

    return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>{$safeTitle}</title></head>
<body style="margin:0;padding:0;background:#F8F7FC;font-family:Arial,Helvetica,sans-serif;color:#20002E;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #E6E6FA;">
        <tr>
          <td style="background:#20002E;padding:20px 28px;color:#ffffff;">
            <strong style="font-size:20px;letter-spacing:0.3px;">Hostel<span style="color:#FF4B2B;">Saathi</span></strong>
          </td>
        </tr>
        <tr>
          <td style="padding:28px;">
            <h2 style="margin:0 0 12px 0;font-size:20px;color:#20002E;">{$safeTitle}</h2>
            <div style="font-size:14px;line-height:1.6;color:#333333;">{$bodyHtml}</div>
            {$ctaHtml}
          </td>
        </tr>
        <tr>
          <td style="background:#F8F7FC;padding:16px 28px;font-size:12px;color:#777777;">
            This is an automated message from HostelSaathi. Please do not share OTPs or passwords with anyone.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;
}

function buildEmailTemplate(string $templateKey, array $vars = []): array
{
    $esc = static fn (string $k, string $default = ''): string =>
        htmlspecialchars((string) ($vars[$k] ?? $default), ENT_QUOTES, 'UTF-8');

    $name       = $esc('name', 'User');
    $hostelName = $esc('hostel_name', 'your hostel');
    $bookingId  = $esc('booking_id');
    $amount     = $esc('amount');
    $checkIn    = $esc('check_in');
    $title      = $esc('title', 'HostelSaathi Notification');
    $message    = nl2br($esc('message'));

    return match ($templateKey) {
        'welcome' => [
            'subject' => 'Welcome to HostelSaathi!',
            'html'    => renderEmailLayout(
                'Welcome to HostelSaathi!',
                "<p>Hi {$name},</p><p>Your HostelSaathi account is ready. Explore verified hostels, compare rooms, and book your stay seamlessly.</p>",
                '/explore',
                'Explore Hostels'
            ),
        ],
        'booking_confirmation' => [
            'subject' => "Booking Request Submitted (#{$bookingId}) — {$hostelName}",
            'html'    => renderEmailLayout(
                'Booking Request Submitted',
                "<p>Hi {$name},</p><p>Your booking request <strong>#{$bookingId}</strong> for <strong>{$hostelName}</strong> (Check-in: <strong>{$checkIn}</strong>) has been submitted.</p><p>Complete payment or track your approval status in My Bookings.</p>",
                '/my-bookings',
                'View My Bookings'
            ),
        ],
        'booking_approval' => [
            'subject' => "Booking Approved (#{$bookingId}) — {$hostelName}",
            'html'    => renderEmailLayout(
                'Booking Approved!',
                "<p>Hi {$name},</p><p>Great news! Your booking <strong>#{$bookingId}</strong> at <strong>{$hostelName}</strong> has been approved by the owner.</p>",
                '/my-bookings',
                'View Booking'
            ),
        ],
        'booking_cancellation' => [
            'subject' => "Booking Cancelled (#{$bookingId}) — {$hostelName}",
            'html'    => renderEmailLayout(
                'Booking Cancelled',
                "<p>Hi {$name},</p><p>Booking <strong>#{$bookingId}</strong> for <strong>{$hostelName}</strong> has been cancelled.</p><p>{$message}</p>",
                '/my-bookings',
                'View Bookings'
            ),
        ],
        'payment_confirmation' => [
            'subject' => "Payment Confirmed (₹{$amount}) — Booking #{$bookingId}",
            'html'    => renderEmailLayout(
                'Payment Successful',
                "<p>Hi {$name},</p><p>We have received and verified your payment of <strong>₹{$amount}</strong> for <strong>{$hostelName}</strong> (Booking #{$bookingId}).</p>",
                '/my-bookings',
                'View Receipt'
            ),
        ],
        'refund_update' => [
            'subject' => "Refund Update (₹{$amount}) — Booking #{$bookingId}",
            'html'    => renderEmailLayout(
                'Refund Processed',
                "<p>Hi {$name},</p><p>A refund of <strong>₹{$amount}</strong> for <strong>{$hostelName}</strong> (Booking #{$bookingId}) has been processed.</p>",
                '/my-bookings',
                'Check Booking Status'
            ),
        ],
        'owner_booking_alert' => [
            'subject' => "New Booking Alert (#{$bookingId}) — {$hostelName}",
            'html'    => renderEmailLayout(
                'New Booking Activity',
                "<p>Hi {$name},</p><p>{$message}</p>",
                '/owner/booking-requests',
                'Manage Booking Requests'
            ),
        ],
        default => [
            'subject' => (string) ($vars['title'] ?? 'HostelSaathi Notification'),
            'html'    => renderEmailLayout($title, "<p>Hi {$name},</p><p>{$message}</p>", $vars['action_url'] ?? '/notifications', 'View Details'),
        ],
    };
}
