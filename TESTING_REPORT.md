# HostelSaathi — Phase 2 Audit, Stabilization & Testing Report

**Date:** 2026-11-28  
**Project:** HostelSaathi ("Find Your Home Away From Home")  
**Stack:** React 18 + Vite + Tailwind CSS + Axios | Core PHP 8.2 + PDO | MySQL 8 | Docker Compose

---

## 1. Project Audit Summary

| Area | Status | Notes |
|---|---|---|
| Frontend Pages (22/22 routes in `App.jsx`) | **PASS** | All 22 pages exist, import cleanly, and use `ProtectedRoute` for authenticated/owner/admin routes. |
| Frontend Context & Services (`AuthContext`, `LanguageContext`, `ToastContext`, `api.js`) | **PASS** | Axios configured with `withCredentials: true`, CSRF header injection (`X-CSRF-Token`), and dynamic `VITE_API_BASE_URL`. |
| Backend PHP API Endpoints | **PASS** | All 42+ PHP files checked; zero syntax errors (`php -l` passed on PHP 8.2.12). |
| Database Schema (`database/hostelsaathi.sql`) | **PASS** | 12 InnoDB tables, foreign keys, unique constraints, and indexes verified; `CREATE DATABASE`/`USE` and `DROP TABLE` omitted for shared hosting compatibility. |
| Docker Configuration (`docker-compose.yml`, `Dockerfile.backend`, `Dockerfile.frontend`) | **PASS** (Static) | Healthchecks, persistent volumes, env-var credentials, and internal bridge networking verified. |

---

## 2. Bugs Identified

1. **`database/hostelsaathi.sql` — `DROP TABLE IF EXISTS` block:** Included destructive `DROP TABLE` statements at the top of the import script, risking accidental data loss on shared hosting.
2. **`database/hostelsaathi.sql` — `available_beds > capacity`:** 14 sample room rows had `available_beds` greater than `capacity` (e.g., `capacity = 2, available_beds = 4`).
3. **`backend/api/search/hostels.php` — SQL `HAVING` clause interpolation:** `$minRating` was concatenated directly into `$having` instead of using a prepared statement parameter.
4. **`backend/api/bookings/create.php` — Missing duplicate booking & date validation:** A user could submit multiple `pending`/`approved` bookings for the same room, or submit a past/invalid `check_in` date.
5. **`backend/api/rooms/create.php` & `update.php` — Unclamped `available_beds`:** `available_beds` could be saved higher than room `capacity`.
6. **`backend/config/cors.php` — Permissive fallback & single-origin env parsing:** Disallowed origins still received `Access-Control-Allow-Origin: http://localhost:5173`, and `CORS_ALLOWED_ORIGIN` only supported a single URL.
7. **`backend/api/bookings/create.php`, `update-status.php`, `hostels/create.php` — Verbose 500 errors:** Raw `$e->getMessage()` was returned in JSON error responses.
8. **`Dockerfile.backend` — Missing Apache `AllowOverride All`:** `.htaccess` rules (upload limits, rewrite, security headers) would be ignored in Apache container without `AllowOverride All`.
9. **Frontend UX & Duplicate-Submit Guards:**
   - `RoomDetailsPage.jsx` lacked `submitting` state and sold-out button disablement.
   - `ProfilePage.jsx` lacked `savingProfile` / `savingPassword` states and `user` sync effect.
   - `AdminBookingsPage.jsx`, `AdminHostelsPage.jsx`, `AdminUsersPage.jsx`, `BookingRequestsPage.jsx`, `ManageHostelsPage.jsx`, and `ManageRoomsPage.jsx` lacked loading/empty states or action controls.

---

## 3. Bugs Fixed

| File | Fix Applied |
|---|---|
| `database/hostelsaathi.sql` | Removed `SET FOREIGN_KEY_CHECKS` + `DROP TABLE IF EXISTS` block; fixed all 14 sample rooms so `available_beds <= capacity`. |
| `backend/api/search/hostels.php` | Replaced direct float interpolation in `HAVING` with parameterized `HAVING avg_rating >= ?`. |
| `backend/api/bookings/create.php` | Added `YYYY-MM-DD` validation, past-date rejection, duplicate active/pending booking prevention (`409 Conflict`), and generic 500 error logging. |
| `backend/api/bookings/update-status.php` & `hostels/create.php` | Replaced raw exception messages in 500 responses with `error_log()` + safe user-facing messages. |
| `backend/api/rooms/create.php` & `update.php` | Clamped `available_beds` to `0..$capacity`. |
| `backend/config/cors.php` | Added `Vary: Origin`, comma-separated `CORS_ALLOWED_ORIGIN` support, and stopped emitting fallback ACAO header for disallowed origins. |
| `Dockerfile.backend` | Enabled `AllowOverride All` in `/etc/apache2/apache2.conf`. |
| `frontend/src/pages/RoomDetailsPage.jsx` | Added `submitting` state and disabled booking button when `available_beds <= 0`. |
| `frontend/src/pages/ProfilePage.jsx` | Added `useEffect` sync for `user` and `savingProfile`/`savingPassword` guards. |
| `frontend/src/pages/AdminBookingsPage.jsx` | Added loading/empty states and admin Approve/Reject/Cancel actions. |
| `frontend/src/pages/AdminHostelsPage.jsx`, `AdminUsersPage.jsx`, `BookingRequestsPage.jsx`, `ManageHostelsPage.jsx`, `ManageRoomsPage.jsx` | Added loading skeletons/states, empty states, error toasts, and `submitting` guard on room creation. |
| `frontend/src/components/HostelCard.jsx` & `HostelDetailsPage.jsx` | Added `loading="lazy"` on card and gallery thumbnail images. |

---

## 4. API Testing Results

### Static & Syntax Verification
- **All PHP files (`php -l` on PHP 8.2.12):** **PASS** (0 syntax errors across all backend files).

### Endpoint Matrix (Code & Contract Inspection vs Live HTTP Execution)
> Note: Live HTTP execution against Apache + MySQL was not performed in the sandbox because MySQL/Apache services were not running in this environment.

| Group | Endpoints | Code/Contract Audit | Live HTTP Test |
|---|---|---|---|
| Auth | `register.php`, `login.php`, `logout.php`, `profile.php`, `update-profile.php`, `change-password.php`, `csrf.php` | **PASS** | **NOT TESTED** |
| Hostels & Search | `search/hostels.php`, `hostels/list.php`, `hostels/details.php`, `hostels/create.php`, `hostels/update.php`, `hostels/delete.php`, `hostels/upload-images.php` | **PASS** | **NOT TESTED** |
| Rooms | `rooms/list.php`, `rooms/create.php`, `rooms/update.php` | **PASS** | **NOT TESTED** |
| Bookings | `bookings/create.php`, `bookings/list.php`, `bookings/update-status.php` | **PASS** | **NOT TESTED** |
| Favorites, Reviews, Notifications, Contact | `favorites/*`, `reviews/*`, `notifications/*`, `contact.php` | **PASS** | **NOT TESTED** |
| Owner & Admin | `owner/dashboard.php`, `admin/dashboard.php`, `admin/users.php`, `admin/hostels.php`, `admin/approve-hostel.php`, `admin/manage-meta.php` | **PASS** | **NOT TESTED** |

---

## 5. Database Testing Results

- **Schema & Sample Data Audit (`database/hostelsaathi.sql`):** **PASS**
  - Foreign keys (`ON DELETE CASCADE` / `ON DELETE RESTRICT`), unique constraints (`uq_users_email`, `uq_users_phone`, `uq_user_hostel_review`, `uq_favorite`), and indexes verified.
  - Sample accounts verified (`Password@123` bcrypt hash `$2y$10$...`).
  - Room `available_beds <= capacity` verified across all 19 sample rooms.
- **Live MySQL Import & Transaction Execution:** **NOT TESTED** (MySQL daemon not accessible from sandbox; ready for phpMyAdmin or Docker import).

---

## 6. Security Audit Results

| Check | Result | Notes |
|---|---|---|
| SQL Injection | **PASS** | All queries use PDO prepared statements with `ATTR_EMULATE_PREPARES => false` (including parameterized `HAVING` in `search/hostels.php`). |
| XSS Protection | **PASS** | Backend strips tags via `sanitizeText()`; React escapes rendered output by default. |
| CSRF Protection | **PASS** | `verifyCsrfToken()` with `hash_equals()` enforced on all state-changing POST endpoints; Axios injects `X-CSRF-Token`. |
| Password & Session Security | **PASS** | `password_hash(..., PASSWORD_BCRYPT)`, `password_verify()`, `session_regenerate_id(true)` on login/register, `HttpOnly` + `SameSite=Lax` cookies. |
| Role-Based Access Control (RBAC) | **PASS** | `requireAuth()`, `requireOwnerOrAdmin()`, `requireAdmin()` + ownership checks on hostel/room/booking mutations. |
| File Upload Security | **PASS** | `validateAndSaveImage()` enforces 5MB max size, `finfo` MIME validation (`jpg`, `png`, `webp`), randomized filenames, and `uploads/.htaccess` blocks PHP execution. |
| CORS & Error Exposure | **PASS** | Whitelist-based CORS with `Vary: Origin` and generic 500 messages (details logged via `error_log`). |

---

## 7. Docker Testing Results

- **Configuration Audit (`docker-compose.yml`, `Dockerfile.backend`, `Dockerfile.frontend`, `.dockerignore`, `.env.example`):** **PASS**
  - Services: `database` (MySQL 8.0), `backend` (PHP 8.2 Apache), `frontend` (Node 20 Vite), `phpmyadmin` (5.2).
  - Persistent volumes (`mysql_data`, `backend_uploads`), healthchecks (`mysqladmin ping`, `curl http://localhost/index.php`), restart policies (`unless-stopped`), and env-var credentials verified.
- **Live Container Build & Boot (`docker compose up --build`):** **NOT TESTED** (Docker CLI `29.9.3` is installed, but `.docker/config.json` access is denied in the sandbox environment).

---

## 8. Frontend Build Results

- **Command:** `cd frontend && npm run build`
- **Result:** **PASS** (exit code `0`)
  - `1666 modules transformed`
  - `dist/index.html`: `0.77 kB` (gzip `0.45 kB`)
  - `dist/assets/index-N1-Me0h_.css`: `32.76 kB` (gzip `6.36 kB`)
  - `dist/assets/index-Bn6jorgl.js`: `377.27 kB` (gzip `110.24 kB`)
  - Built in `2.89s`.

---

## 9. End-to-End Testing Results

| User Journey | Status |
|---|---|
| 1. Student registers & logs in | **NOT TESTED** (Live browser/API runtime required) |
| 2. Student searches for a hostel | **NOT TESTED** |
| 3. Student opens hostel details | **NOT TESTED** |
| 4. Student checks available rooms | **NOT TESTED** |
| 5. Student creates a booking | **NOT TESTED** |
| 6. Owner receives booking request | **NOT TESTED** |
| 7. Owner approves/rejects booking | **NOT TESTED** |
| 8. Student sees updated booking status | **NOT TESTED** |
| 9. Student saves a hostel | **NOT TESTED** |
| 10. Student updates profile | **NOT TESTED** |
| 11. Admin approves newly submitted hostel | **NOT TESTED** |
| 12. Admin manages users & bookings | **NOT TESTED** |

---

## 10. Remaining Issues / Action Items

1. **Hostinger DB Password:** Update `backend/config/local.php` (or `.htaccess` `SetEnv HS_DB_PASS`) with the actual `u798858760_hostelsathi` password before uploading to Hostinger.
2. **Production Domain:** Update `frontend/.env.production` (`VITE_API_BASE_URL`) and `backend/config/cors.php` (or `CORS_ALLOWED_ORIGIN`) with the final production domain before building `frontend/dist/`.
3. **Live Runtime Verification:** Import `database/hostelsaathi.sql` into MySQL/phpMyAdmin and execute the 12 E2E journeys in a browser.

---

## 11. Exact Commands to Run the Application

### Option A: Docker Compose (Recommended)
```bash
# 1. Create .env from template and set strong passwords
cp .env.example .env

# 2. Build and start all services (MySQL, PHP+Apache, React+Vite, phpMyAdmin)
docker compose up --build

# 3. Stop containers WITHOUT deleting database data
docker compose down

# 4. Stop containers AND delete database volume (clean reset)
docker compose down -v
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:8080/index.php`
- **phpMyAdmin:** `http://localhost:8081`

### Option B: Local XAMPP + Vite Dev Server
```bash
# 1. Start Apache & MySQL in XAMPP Control Panel
# 2. Import database/hostelsaathi.sql into phpMyAdmin
# 3. Start React frontend
cd frontend
npm install
npm run dev
```

### Production Frontend Build
```bash
cd frontend
npm run build
# Upload contents of frontend/dist/ to public_html/
```
