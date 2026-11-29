# HostelSaathi – Deployment Verification Checklist
## Phase 10: Post-Upload Smoke & Acceptance Verification

**Target URL:** `https://YOUR_DOMAIN.com`  
**Status:** ⬜ PENDING DEPLOYMENT (Do not mark PASS until verified live on Hostinger)

---

## 1. Infrastructure & Security Verification

| # | Check | Expected Result | Status |
|---|---|---|---|
| 1 | HTTPS Redirect | `http://YOUR_DOMAIN.com` redirects (301) to `https://YOUR_DOMAIN.com` | ⬜ NOT TESTED |
| 2 | SSL Certificate | Valid Let's Encrypt certificate, no mixed-content warnings | ⬜ NOT TESTED |
| 3 | `.env` Protection | `https://YOUR_DOMAIN.com/.env` returns HTTP 403 or 404 | ⬜ NOT TESTED |
| 4 | Internal PHP Dirs | `https://YOUR_DOMAIN.com/config/database.php` returns HTTP 403 | ⬜ NOT TESTED |
| 5 | Uploads PHP Block | Uploading/requesting `.php` in `/uploads/` returns HTTP 403 | ⬜ NOT TESTED |
| 6 | SPA Refresh | Navigating to `/explore`, `/login`, `/dashboard` and pressing F5 loads React app (no 404) | ⬜ NOT TESTED |
| 7 | PHP Error Display | Triggering an invalid API request returns clean JSON, no PHP stack traces | ⬜ NOT TESTED |

---

## 2. Functional End-to-End Verification

| # | Module | Verification Steps | Status |
|---|---|---|---|
| 1 | **Homepage** | Load `https://YOUR_DOMAIN.com`; verify cities, featured hostels, and images load cleanly | ⬜ NOT TESTED |
| 2 | **Registration & Login** | Register a new student account, log out, log back in; verify session persists on refresh | ⬜ NOT TESTED |
| 3 | **Hostel Search** | Filter by city, gender (`boys`/`girls`/`co-living`), and price range on `/explore` | ⬜ NOT TESTED |
| 4 | **Hostel Details** | Open a hostel listing; verify description, facilities, gallery, and map/location info | ⬜ NOT TESTED |
| 5 | **Room Availability** | Check room types, monthly rent, and `available_beds` count | ⬜ NOT TESTED |
| 6 | **Booking** | Submit a booking request as student; confirm HTTP 201 and entry appears in My Bookings | ⬜ NOT TESTED |
| 7 | **Owner Approval** | Log in as hostel owner; approve booking; verify `available_beds` decrements | ⬜ NOT TESTED |
| 8 | **Student Notifications** | Verify notification bell counter increments and booking approval notification appears | ⬜ NOT TESTED |
| 9 | **Admin Dashboard** | Log in as production admin; verify stats, hostel approval, and payments tabs load | ⬜ NOT TESTED |
| 10 | **Payment (Test Mode)** | With `rzp_test_...` keys, create a test order and verify signature validation works | ⬜ NOT TESTED |
| 11 | **Uploads** | As owner, upload a hostel image; verify it saves in `/uploads/` and renders in browser | ⬜ NOT TESTED |
| 12 | **Mobile Responsiveness** | Test homepage, search filters, navbar, and booking flow at 375px mobile viewport | ⬜ NOT TESTED |
| 13 | **SMTP Email** | Trigger registration or booking approval; verify email arrives in inbox (not spam) | ⬜ NOT TESTED |
