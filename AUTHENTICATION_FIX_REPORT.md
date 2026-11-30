# HostelSaathi – Authentication Fix Report

**Date:** 2026-11-29  
**Scope:** Backend PHP auth/session/CORS/CSRF/RBAC fixes, Frontend React auth state & route fixes, and Deployment sync.

---

## 1. Summary of Fixes Applied

### Backend (`backend/` & synced to `HostelSaathi_Deployment/public_root/`)

1. **`backend/config/env_loader.php` (Added & Wired)**
   - Added `.env` loader (`../hostelsaathi-config/.env` with fallback to `public_html/.env`) that never overwrites existing Docker environment variables (`getenv($key) === false`).
   - Required `env_loader.php` at the top of `backend/config/database.php` and `backend/config/cors.php` so Hostinger shared hosting actually reads `HS_DB_HOST`, `HS_DB_NAME`, `HS_DB_USER`, `HS_DB_PASS`, and `CORS_ALLOWED_ORIGIN`.

2. **`backend/config/cors.php` (CORS & Session Hardening)**
   - Removed the fallback `Access-Control-Allow-Origin: http://localhost:5173` header when `Origin` is empty (same-origin requests).
   - Enabled `session.use_strict_mode = 1` and `session.gc_maxlifetime = 604800`.
   - Enforced server-side idle timeout (24 hours = `86400`s) and absolute session lifetime (7 days = `604800`s), regenerating session ID and rotating CSRF token upon expiry.

3. **`backend/middleware/auth.php` (Authoritative DB Role Validation)**
   - Updated `getCurrentUser()` to query `SELECT id, role FROM users WHERE id = ? LIMIT 1` so deleted accounts are rejected and `$_SESSION['user_role']` is always synced from the database rather than trusted blindly.

4. **`backend/api/auth/login.php` (Validation, SQLi-safe Lookup & Session Rotation)**
   - Separated email lookup (`WHERE email = ?` after `strtolower` + `FILTER_VALIDATE_EMAIL`) from phone lookup (`WHERE phone = ? OR phone = ?` using normalized digits, rejecting `< 10` digits) — eliminating the empty-string `phone = ''` match bug.
   - Kept generic `'Invalid credentials. Please check your email/mobile and password.'` (401) with `password_verify()`.
   - Added `last_activity`, `session_created_at`, and CSRF token rotation (`$_SESSION['csrf_token']`) on login.

5. **`backend/api/auth/register.php` & `backend/api/auth/otp-verify.php`**
   - Added `last_activity`, `session_created_at`, and CSRF token rotation on registration/OTP login.
   - Preserved existing `allowedRoles = ['student', 'professional', 'owner']` (never allowing public registration as `admin`).

6. **`backend/api/auth/logout.php`**
   - Updated `setcookie()` to array syntax including `samesite` (`Lax`), `httponly`, and `secure` flags alongside `session_destroy()`.

### Frontend (`frontend/src/` & built to `HostelSaathi_Deployment/public_root/`)

1. **`frontend/src/App.jsx`**
   - Changed `OtpVerificationPage` from `lazy()` to eager import to prevent lazy-chunk load blank screens during login->OTP transitions.
   - Added `ErrorBoundary` around `<Suspense>` so unexpected runtime errors render a recovery card instead of a blank screen.

2. **`frontend/src/services/api.js`**
   - Dispatches `hs:unauthorized` event on `401` responses from protected endpoints (excluding auth action endpoints) so expired sessions clear React state immediately.

3. **`frontend/src/context/AuthContext.jsx`**
   - Listens for `hs:unauthorized` to clear `user`, `notifications`, `unreadCount`, `csrfToken`, and stop polling.
   - Wrapped `logout()` in `try ... finally` so client auth state is always cleared even if the server request fails.

4. **`frontend/src/pages/LoginPage.jsx` & `frontend/src/components/ProtectedRoute.jsx`**
   - Added duplicate-submit guard (`if (submitting) return;`), empty-field validation, and malformed-email validation in `LoginPage.jsx`.
   - Restored Demo OTP button label (`Continue to Demo OTP`) and Demo OTP UI in `OtpVerificationPage.jsx` per user request.
   - Updated `ProtectedRoute.jsx` to redirect role-mismatched authenticated users to their actual dashboard (`/admin`, `/owner`, `/dashboard`).

---

## 2. Database Changes

- **Zero destructive schema changes.** Existing `users` table and roles (`student`, `professional`, `owner`, `admin`) remain 100% compatible.

---

## 3. Local & Hostinger Deployment Instructions

### Local Docker
```powershell
cd "c:\Hostel Sathi"
docker compose up -d --build
```
Or to sync just backend files into a running container:
```powershell
docker cp "c:\Hostel Sathi\backend\." hostelsaathi-backend:/var/www/html/
```

### Hostinger Shared Hosting
1. Upload `c:\Hostel Sathi\hostelsaathi_public_root_upload.zip` into `public_html` via Hostinger File Manager and extract it.
2. Ensure `public_html/.env` (or `../hostelsaathi-config/.env`) exists and is **not overwritten**, containing:
   ```env
   HS_DB_HOST=127.0.0.1
   HS_DB_NAME=u798858760_hostelsaathi
   HS_DB_USER=u798858760_hostelsaathi
   HS_DB_PASS=YOUR_MYSQL_PASSWORD
   ```
3. Verify `https://hostelsaathi.binakamke.com/` loads cleanly over HTTPS (same-origin `/api/*`).
