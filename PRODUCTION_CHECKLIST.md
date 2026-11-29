# HostelSaathi – Production Readiness & Smoke Test Checklist

## Pre-Deployment Verification (Local Package)

| Item | Status | Notes |
|---|---|---|
| React production build (`VITE_API_BASE_URL=""` same-origin `/api`) | **PASS** | Built into `hostinger-deploy/public_html/` (1675 modules, 28 chunks) |
| PHP syntax lint across all deployment PHP files | **PASS** | `DEPLOY_PHP_LINT_OK` |
| Clean production SQL schema (no demo users/bookings) | **PASS** | `hostinger-deploy/database/hostelsaathi_production_schema.sql` |
| `.env` outside `public_html` loader (`env_loader.php`) | **PASS** | Wired into `config/cors.php` and `config/database.php` |
| PHP execution blocked in `uploads/.htaccess` | **PASS** | `php_flag engine off` + `FilesMatch` deny |
| `.htaccess` HTTPS redirect, SPA fallback, gzip, cache, internal dir block | **PASS** | Configured in `hostinger-deploy/public_html/.htaccess` |

---

## Post-Deployment Production Smoke Tests (Run After Upload)

| # | Test | Status | Verification Command / Check |
|---|---|---|---|
| 1 | Homepage (`https://YOUR_DOMAIN.com/`) | **NOT TESTED** | HTTP 200, zero console errors |
| 2 | Explore page & SPA refresh (`/explore`, `/notifications`) | **NOT TESTED** | Browser refresh returns 200 (not 404) |
| 3 | Hostel search & details (`/api/search/hostels.php`, `/api/hostels/details.php`) | **NOT TESTED** | Valid JSON + `Cache-Control` headers |
| 4 | Student registration & login (`/register`, `/login`) | **NOT TESTED** | `Secure` + `HttpOnly` cookie set over HTTPS |
| 5 | Owner login, hostel creation & room management | **NOT TESTED** | Verify DB rows in `hostels` and `rooms` |
| 6 | Booking workflow (create -> approve -> status update) | **NOT TESTED** | Verify DB rows in `bookings` |
| 7 | Razorpay test mode (`rzp_test_*`) checkout + webhook | **NOT TESTED** | Verify `payments` & `webhook_events` |
| 8 | Notifications & SMTP email delivery | **NOT TESTED** | Check `notification_delivery_logs` |
| 9 | Profile management & hostel image uploads | **NOT TESTED** | Verify image renders + `/uploads/test.php` returns 403 |
| 10 | Sensitive file protection (`/.env`, `/config/database.php`) | **NOT TESTED** | Must return HTTP 403 |
| 11 | Mobile responsiveness | **NOT TESTED** | Inspect 375px viewport |
