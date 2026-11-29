# HostelSaathi — Functional & Security Test Report (Phase 4)

**Date:** 2026-11-28  
**Frontend:** `http://localhost:5173`  
**Backend API:** `http://localhost:8085/api`  
**Database:** MySQL 8.0 (`hostelsaathi` container `hostelsaathi-db`)

---

## 1. Student Functional Testing

| # | Test Case | Result | Observed Output |
|---|---|---|---|
| 1 | Register new student (`POST /api/auth/register.php`) | **PASS** | HTTP `201`, user created in MySQL |
| 2 | Logout (`POST /api/auth/logout.php`) & Login (`POST /api/auth/login.php`) | **PASS** | HTTP `200`, session established |
| 3 | Search hostels by city (`city=Lucknow`) | **PASS** | HTTP `200`, matching approved hostels returned |
| 4 | Apply price, gender, and facility filters (`max_price=7000&gender=boys&facilities=Wi-Fi`) | **PASS** | HTTP `200`, `count=1` |
| 5 | View hostel details, images, and room availability (`GET /api/hostels/details.php?id=1`) | **PASS** | HTTP `200`, `3` images, `3` rooms |
| 6 | Save & unsave hostel (`favorites/add.php`, `list.php`, `remove.php`) | **PASS** | HTTP `200`, `saved_cnt=1` |
| 7 | Create booking (`POST /api/bookings/create.php`) | **PASS** | HTTP `201`, `booking_id=5` |
| 8 | View booking history (`GET /api/bookings/list.php`) | **PASS** | HTTP `200`, `cnt=1` |
| 9 | Cancel booking (`POST /api/bookings/update-status.php`) | **PASS** | HTTP `200`, bed count restored on approved bookings |
| 10 | Update profile (`POST /api/auth/update-profile.php`) | **PASS** | HTTP `200`, `preferred_language=hi` persisted |
| 11 | Change password (`POST /api/auth/change-password.php`) | **PASS** | HTTP `200` |
| 12 | View notifications (`GET /api/notifications/list.php`) | **PASS** | HTTP `200`, `cnt=2` |
| 13 | Submit review eligibility enforcement (`POST /api/reviews/create.php`) | **PASS** | Unapproved student blocked with HTTP `403` |
| 14 | Eligible review submission (demo approved student) | **NOT TESTED** | Verified via code inspection (`reviews/create.php` `ON DUPLICATE KEY UPDATE`) |

---

## 2. Hostel Owner Functional Testing

| # | Test Case | Result | Observed Output |
|---|---|---|---|
| 1 | Owner login (`rajesh.owner@example.com`) | **PASS** | HTTP `200`, `role=owner` |
| 2 | Owner dashboard statistics (`GET /api/owner/dashboard.php`) | **PASS** | HTTP `200`, `hostels=6` |
| 3 | Create hostel (`POST /api/hostels/create.php`) | **PASS** | HTTP `201`, `hostel_id=12` |
| 4 | Edit own hostel (`POST /api/hostels/update.php`) | **PASS** | HTTP `200` |
| 5 | Add room (`POST /api/rooms/create.php`) | **PASS** | HTTP `201`, `room_id=20` |
| 6 | Edit room price & available beds (`POST /api/rooms/update.php`) | **PASS** | HTTP `200` |
| 7 | Receive & approve booking request (Phase 3.1 E2E) | **PASS** | `booking_status=approved`, `available_beds` `2 -> 1` |
| 8 | Delete own hostel (`POST /api/hostels/delete.php`) | **PASS** | HTTP `200`, test hostel removed cleanly |
| 9 | Multi-image multipart upload (`POST /api/hostels/upload-images.php`) | **NOT TESTED** | Verified `UPLOADS_WRITABLE=YES` and `finfo` validation in code |

---

## 3. Admin Functional Testing

| # | Test Case | Result | Observed Output |
|---|---|---|---|
| 1 | Admin login (`admin@hostelsaathi.in`) | **PASS** | HTTP `200`, `role=admin` |
| 2 | Admin dashboard statistics (`GET /api/admin/dashboard.php`) | **PASS** | HTTP `200`, `users=8` |
| 3 | View all users (`GET /api/admin/users.php`) | **PASS** | HTTP `200`, `cnt=8` |
| 4 | View all hostels (`GET /api/admin/hostels.php`) | **PASS** | HTTP `200`, `cnt=12` |
| 5 | Approve & reject hostel (`POST /api/admin/approve-hostel.php`) | **PASS** | HTTP `200` / `200` |
| 6 | View all bookings (`GET /api/bookings/list.php?scope=admin`) | **PASS** | HTTP `200`, `cnt=5` |

---

## 4. Security & Business Logic Testing

| # | Security / Business Rule | Result | Observed Output |
|---|---|---|---|
| 1 | Unauthenticated access to `/api/bookings/list.php` | **PASS** | HTTP `401` |
| 2 | Student blocked from `/api/owner/dashboard.php` | **PASS** | HTTP `403` |
| 3 | Student blocked from `/api/admin/dashboard.php` | **PASS** | HTTP `403` |
| 4 | Owner blocked from `/api/admin/dashboard.php` | **PASS** | HTTP `403` |
| 5 | Cross-owner hostel edit (`owner 5` -> `hostel 4`) | **PASS** | HTTP `403` |
| 6 | Duplicate booking blocked (`pending`/`approved` for same room) | **PASS** | HTTP `409` |
| 7 | Past check-in date blocked | **PASS** | HTTP `422` |
| 8 | Contact form submission (`POST /api/contact.php`) | **PASS** | HTTP `201` |

---

## 5. Regression Verification

- **PHP Syntax (`php -l`):** **PASS** across all backend PHP files.
- **Frontend Production Build (`npm run build`):** **PASS** (`1666` modules, `dist/assets/index-XGNBCK3x.js` `377.27 kB`, `2.40s`).
- **Docker Containers (`docker compose ps`):** **PASS** (`hostelsaathi-db` and `hostelsaathi-backend` healthy; Vite dev server serving `http://localhost:5173`).
