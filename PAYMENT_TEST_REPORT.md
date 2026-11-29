# HostelSaathi — Payment & Commission Test Report

**Date:** 2026-11-28  
**Test Script:** `phase5_payment_tests.ps1`  
**Backend:** `http://localhost:8085` (Docker `hostelsaathi-backend`)  
**Database:** `hostelsaathi` (Docker `hostelsaathi-db`)  
**Frontend:** `http://localhost:5173` (Docker `hostelsaathi-frontend`)

---

## 1. Automated Payment Integration Test Results (`PASS=20, FAIL=0`)

| # | Test Case | Status | Observed Result |
| :--- | :--- | :--- | :--- |
| 1 | Student Register & Login | **PASS** | `POST /api/auth/register.php` (201) + `POST /api/auth/login.php` (200) |
| 2 | Owner Login | **PASS** | `POST /api/auth/login.php` (200) |
| 3 | Admin Login | **PASS** | `POST /api/auth/login.php` (200) |
| 4 | Create Booking #1 | **PASS** | `POST /api/bookings/create.php` -> `booking_id=9` |
| 5 | Create Razorpay Order #1 | **PASS** | `POST /api/payments/create-order.php` -> HTTP 201, `order_id=order_test_be1020e3080186b9`, `amount_inr=5500`, `sandbox=true` |
| 6 | Duplicate Order Prevention | **PASS** | Second `create-order.php` call returned HTTP 200 with `reused=true`, same `order_id`, and `1` row in `payments` |
| 7 | Verify Payment Failure Path | **PASS** | `POST /api/payments/verify-payment.php` (`action=failed`) -> `recorded=true`, DB `payments=failed`, `bookings=failed` |
| 8 | Invalid HMAC Signature Rejected | **PASS** | `POST /api/payments/verify-payment.php` with invalid signature -> HTTP 400 |
| 9 | Verify Payment Success (HMAC) | **PASS** | Valid HMAC-SHA256 signature -> HTTP 200, DB `payments=paid`, `signature_verified=1`, `bookings=paid` |
| 10 | Commission Calculation (10%) | **PASS** | `gross=5500.00`, `platform_commission=550.00`, `owner_earning=4950.00`, `payout_status=pending` |
| 11 | Webhook Invalid Signature Rejected | **PASS** | `POST /api/payments/webhook.php` with invalid `X-Razorpay-Signature` -> HTTP 400 |
| 12 | Webhook Captured + Idempotency | **PASS** | Valid `payment.captured` webhook -> `status=processed`, `bookings.payment_status=paid`; replay -> `duplicate=true` |
| 13 | Commission Eligible on Approval | **PASS** | Owner `POST /api/bookings/update-status.php` (`approved`) -> `payout_status=eligible` |
| 14 | Payment Status API | **PASS** | `GET /api/payments/payment-status.php?booking_id=9` -> HTTP 200, `payment_status=paid` |
| 15 | Owner Earnings & Payout APIs | **PASS** | `GET /api/owner/earnings.php` & `/api/owner/payout-history.php` -> HTTP 200 (`eligible_payouts=4950.00`, `net_earnings=13950.00`) |
| 16 | Admin Process Payout | **PASS** | `POST /api/admin/process-payout.php` -> HTTP 201, `commission_transactions.payout_status=paid`, `owner_payouts` row created |
| 17 | Admin Refund | **PASS** | `POST /api/admin/payments.php` (`action=refund`) -> DB `payments=refunded`, `bookings=refunded`, `commission=reversed` |
| 18 | Commission Percentage Update | **PASS** | Updated to `12.50%`, verified in `platform_settings`, then restored to `10.00%` |
| 19 | Unauthorized Admin Endpoints Blocked | **PASS** | Student GET/POST and Owner GET to admin payment/payout endpoints all returned HTTP 403 |
| 20 | Docker Restart Persistence | **PASS** | `docker compose restart database backend` -> both healthy, `2` payment rows persisted |

---

## 2. Build, Lint & Runtime Verification

| Check | Status | Details |
| :--- | :--- | :--- |
| PHP Syntax Lint (`php -l`) | **PASS** | `PHP_LINT_OK` across all files in `backend/` |
| Frontend Production Build (`npm run build`) | **PASS** | Vite v7.3.8 built `1671` modules (`dist/assets/index-Kk7qL1A6.js`, `400.71 kB`) in `4.92s` |
| Docker Containers Health (`docker compose ps`) | **PASS** | `hostelsaathi-db`, `hostelsaathi-backend`, `hostelsaathi-frontend` all `Up (healthy)` |
| Frontend SPA Routes (`http://localhost:5173`) | **PASS** | `/explore`, `/admin/payments`, `/payment-success` returned HTTP `200` |
| Live Browser DevTools QA (Payment Pages) | **NOT TESTED** | Chrome DevTools remote debugging (`DevToolsActivePort`) was not active during this run |
| Live Razorpay Checkout JS (`checkout.js`) | **NOT TESTED** | Local `.env` uses `rzp_test_sandbox_*` placeholder credentials; real `rzp_test_*` keys from Razorpay Dashboard are required to open live Razorpay Test Checkout |
