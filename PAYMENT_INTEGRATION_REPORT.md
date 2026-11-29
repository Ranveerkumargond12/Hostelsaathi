# HostelSaathi — Razorpay Payment & Commission Integration Report

**Date:** 2026-11-28  
**Environment:** React + Vite + Tailwind CSS / Core PHP 8.2 + PDO / MySQL 8.0 / Docker Compose  
**Frontend URL:** `http://localhost:5173`  
**Backend URL:** `http://localhost:8085`

---

## 1. Payment Architecture Overview

HostelSaathi implements **Razorpay Standard Checkout** with server-authoritative order creation, HMAC-SHA256 signature verification, idempotent webhook processing, and automated platform commission tracking.

```text
Student selects hostel & room (HostelDetailsPage / RoomDetailsPage)
  └─▶ POST /api/bookings/create.php (creates booking with payment_status = 'unpaid')
        └─▶ Redirects to /checkout/:bookingId (CheckoutPage)
              └─▶ POST /api/payments/create-order.php (server computes amount, creates/reuses Razorpay order)
                    └─▶ Opens Razorpay Standard Checkout (checkout.js)
                          ├─▶ Success: POST /api/payments/verify-payment.php (HMAC-SHA256 verified)
                          │     └─▶ Updates payments & bookings ('paid'), creates commission_transactions ('pending')
                          │     └─▶ Redirects to /payment-success
                          ├─▶ Failure / Dismiss: POST /api/payments/verify-payment.php (action='failed')
                          │     └─▶ Redirects to /payment-failed
                          └─▶ Async Confirmation: POST /api/payments/webhook.php (X-Razorpay-Signature verified)
                                └─▶ Handles payment.captured, order.paid, payment.failed, refund.processed
```

---

## 2. Database Schema Changes

Applied via `database/migrations/002_payments_and_commissions.sql`:

1. **`bookings` (Extended):**
   - Added `check_out DATE NULL`
   - Added `total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00`
   - Added `payment_status ENUM('unpaid','pending','paid','failed','refunded','partial_refund') NOT NULL DEFAULT 'unpaid'`
   - Added `cancelled_at TIMESTAMP NULL`
2. **`payments`:** Stores Razorpay orders, payment IDs, amounts, currency (`INR`), `payment_status`, `payment_method`, `signature_verified`, `refund_id`, `refund_amount`, `refunded_at`, `failure_reason`, and timestamps, with FK to `bookings(id)` and `users(id)` and unique `razorpay_order_id`.
3. **`commission_transactions`:** Tracks `gross_amount`, `platform_commission`, `owner_earning`, `commission_percentage`, `payout_status` (`pending`, `eligible`, `paid`, `reversed`), and `payout_id`, with FKs to `bookings(id)`, `payments(id)`, and `users(id)`.
4. **`owner_payouts`:** Records admin-processed owner payouts (`owner_id`, `processed_by`, `amount`, unique `payout_reference`, `payout_status`, `notes`, `paid_at`).
5. **`webhook_events`:** Stores unique `event_id`, `event_type`, `processing_status`, and `payload_hash` for strict webhook idempotency.
6. **`payment_audit_logs`:** Immutable audit trail for order creation, payment verification, failures, invalid signatures, webhooks, commission updates, refunds, and payouts.
7. **`platform_settings`:** Stores `commission_percentage` (seeded at `10.00`).

---

## 3. Backend Payment & Commission API Endpoints

| Endpoint | Method | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/payments/create-order.php` | `POST` | Authenticated + CSRF | Computes authoritative booking amount, reuses existing unpaid `created` order or creates a new Razorpay order. |
| `/api/payments/verify-payment.php` | `POST` | Authenticated + CSRF | Verifies `razorpay_order_id|razorpay_payment_id` HMAC-SHA256 signature, records failures/cancellations, updates `payments`/`bookings`, creates `commission_transactions`, and sends notifications. |
| `/api/payments/webhook.php` | `POST` | Razorpay HMAC Header | Verifies `X-Razorpay-Signature`, enforces `webhook_events` idempotency, processes `payment.captured`, `order.paid`, `payment.failed`, and `refund.processed`. |
| `/api/payments/payment-status.php` | `GET` | Authenticated | Returns payment status for a `booking_id` or the authenticated user's payment history. |
| `/api/owner/earnings.php` | `GET` | Owner / Admin | Returns owner revenue, platform commission, net earnings, eligible/pending/completed payouts, and transaction list. |
| `/api/owner/payout-history.php` | `GET` | Owner / Admin | Returns owner payout history from `owner_payouts`. |
| `/api/admin/payments.php` | `GET`, `POST` | Admin (+ CSRF on POST) | `GET` returns stats, payments, owner balances, and payouts; `POST` handles `update_commission` (0–50%) and `refund`. |
| `/api/admin/process-payout.php` | `POST` | Admin + CSRF | Atomically pays out all `eligible` `commission_transactions` for an `owner_id` and records an `owner_payouts` entry. |

---

## 4. Razorpay Configuration

Credentials are read exclusively from environment variables in `backend/config/razorpay.php` (`getRazorpayConfig()`):

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

> **Sandbox Mode Note:** When `RAZORPAY_KEY_ID` uses the `rzp_test_sandbox_*` prefix, `createRazorpayOrder()` generates a local `order_test_*` order without calling the live Razorpay API, and `CheckoutPage.jsx` flags `order.sandbox === true` so no fake client-side payment verification is performed. To run live Razorpay Test Checkout in the browser, replace the sandbox keys in `.env` with real `rzp_test_*` credentials from the Razorpay Dashboard and restart the backend container.

---

## 5. Commission & Security Measures

- **Commission Lifecycle:** On verified payment, `commission_transactions` is created with `payout_status = 'pending'`. When the hostel owner approves the booking (`/api/bookings/update-status.php`), eligible commissions transition to `eligible`. When the admin processes a payout (`/api/admin/process-payout.php`), `eligible` rows transition to `paid`. Refunds mark unpaid commissions as `reversed`.
- **Security Controls:**
  - `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` never leave the server; `backend/.htaccess` blocks direct HTTP access to `config/razorpay.php`.
  - Server-side `room.price * number_of_beds` calculation prevents client-side amount tampering.
  - All state-changing endpoints use `PDO::beginTransaction()` with `SELECT ... FOR UPDATE`, prepared statements, role middleware (`requireAuth`, `requireOwnerOrAdmin`, `requireAdmin`), and CSRF validation (`verifyCsrfToken()`), while `webhook.php` uses `hash_equals` HMAC verification.
