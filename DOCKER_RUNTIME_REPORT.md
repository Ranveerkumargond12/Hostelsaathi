# HostelSaathi — Docker Runtime Verification Report

**Date:** 2026-11-28  
**Docker Version:** `29.9.3`  
**Docker Compose Version:** `v5.7.1`  
**Frontend URL:** `http://localhost:5173`  
**Backend URL:** `http://localhost:8085`  
**Database:** `hostelsaathi` (`mysql:8.0`, internal `hostelsaathi_net:3306`)

---

## 1. Container Status & Health

| Container | Service | Status | Health |
|---|---|---|---|
| `hostelsaathi-db` | `database` | Up | **PASS** (`healthy`) |
| `hostelsaathi-backend` | `backend` | Up | **PASS** (`healthy`) |
| `hostelsaathi-frontend` | `frontend` | Up | **PASS** (`healthy`) |

---

## 2. Database Verification (`hostelsaathi`)

| Check | Result | Observed Output |
|---|---|---|
| SQL auto-initialization (`01-hostelsaathi.sql`) | **PASS** | Executed cleanly on first boot. |
| All 12 tables created | **PASS** | `bookings`, `cities`, `contact_messages`, `facilities`, `favorites`, `hostel_facilities`, `hostel_images`, `hostels`, `notifications`, `reviews`, `rooms`, `users`. |
| Foreign keys (`TABLE_CONSTRAINTS`) | **PASS** | `13` foreign keys verified. |
| Sample data loaded | **PASS** | `6` initial demo users (`7` after E2E register), `11` hostels, `19` rooms. |
| Persistence across `docker compose restart` | **PASS** | Data intact (`11` hostels, `7` users) after restart. |

---

## 3. PHP Backend & Nginx Frontend Verification

| Check | Result | Observed Output |
|---|---|---|
| PHP extensions (`pdo_mysql`, `gd`) | **PASS** | `EXT_PDO_MYSQL=YES`, `EXT_GD=YES`. |
| Upload directory writable (`www-data`) | **PASS** | `UPLOADS_WRITABLE=YES` (`/var/www/html/uploads/hostels`). |
| Backend health (`GET /index.php`) | **PASS** | HTTP `200`, `{"success":true,"app":"HostelSaathi REST API",...}`. |
| Hostels DB query (`GET /api/hostels/list.php?limit=2`) | **PASS** | HTTP `200`, `success=True`, `count=2`. |
| CORS preflight (`OPTIONS /api/auth/login.php`, Origin `http://localhost:5173`) | **PASS** | HTTP `204`, `Access-Control-Allow-Origin: http://localhost:5173`. |
| Frontend root (`GET http://localhost:5173/`) | **PASS** | HTTP `200`. |
| Frontend SPA refresh (`GET http://localhost:5173/explore`) | **PASS** | HTTP `200` (Nginx `try_files` SPA fallback works). |

---

## 4. Authentication & Booking Workflow E2E Results

Executed via real HTTP requests with session cookies (`WebRequestSession`) and `X-CSRF-Token` against `http://localhost:8085/api` + live MySQL verification:

| Step | Test | Result | Observed Result |
|---|---|---|---|
| 1 | Student registration (`POST /api/auth/register.php`) | **PASS** | `success=True`, created `user_id=7`. |
| 2 | Session persistence (`GET /api/auth/profile.php`) | **PASS** | `authenticated=True`, `role=student`. |
| 3 | Logout (`POST /api/auth/logout.php`) | **PASS** | `success=True`. |
| 4 | Student login (`POST /api/auth/login.php`) | **PASS** | `success=True`, `role=student`. |
| 5 | Search & Room check (`GET /api/search/hostels.php`, `details.php`) | **PASS** | Found `2` hostels in Lucknow; Room 1 `available_beds=2`. |
| 6 | Create booking (`POST /api/bookings/create.php`) | **PASS** | `booking_id=4`; MySQL confirmed `booking_status = 'pending'`. |
| 7 | Owner login & approve (`POST /api/bookings/update-status.php`) | **PASS** | `success=True`; MySQL confirmed `booking_status = 'approved'` and Room 1 `available_beds` decremented from `2` to `1`. |
| 8 | Student sees updated status & cancels | **PASS** | Student saw `approved`; after cancel, MySQL confirmed `cancelled` and Room 1 `available_beds` restored to `2`. |
| 9 | Admin login & dashboard (`GET /api/admin/dashboard.php`) | **PASS** | `success=True`, `role=admin`, `total_hostels=11`. |

---

## 5. Browser Testing

| Check | Result | Notes |
|---|---|---|
| Live Chrome DevTools inspection (`http://localhost:5173`) | **NOT TESTED** | Chrome remote debugging was not enabled on the host (`DevToolsActivePort` not found). |

---

## 6. Errors Fixed During Runtime Setup

1. **Port `8080` conflict on host:** An unrelated `php-server` container was already bound to `0.0.0.0:8080`. Configured `BACKEND_PORT=8085` and `VITE_API_BASE_URL=http://localhost:8085` in `.env` and rebuilt `frontend`.
2. **Backend HTTP `403` (`AH01797: client denied by server configuration`):** `backend/.htaccess` contained `<FilesMatch "\.(php|...)"> Deny from all </FilesMatch>` at the backend root, blocking all PHP API execution once `AllowOverride All` was enabled. Removed that block from `backend/.htaccess` (keeping `backend/uploads/.htaccess` to block PHP execution inside `/uploads/`), updated config file protection to `Require all denied`, and rebuilt `backend`.

---

## 7. Remaining Issues

1. **Interactive Browser QA:** Open `http://localhost:5173` in Chrome/Edge to visually inspect console/network tabs, image rendering, voice search mic prompt, and mobile viewport layout.
