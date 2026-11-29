# HostelSaathi – Authentication Audit Report

**Date:** 2026-11-29  
**Scope:** Full-stack authentication, session management, RBAC, CSRF, CORS, and Local Docker / Hostinger environment compatibility.

---

## 1. Executive Summary

The authentication audit inspected all frontend auth components (`LoginPage.jsx`, `RegisterPage.jsx`, `OtpVerificationPage.jsx`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `api.js`), all PHP auth endpoints (`backend/api/auth/*`), middleware (`auth.php`, `owner.php`, `admin.php`, `rate_limit.php`), config (`cors.php`, `database.php`, `env_loader.php`, `otp.php`), `users` table schema, and deployment parity (`HostelSaathi_Deployment/public_root/`).

Several critical root causes were identified explaining both production Hostinger failures (`Database connection failed`) and local session/login issues.

---

## 2. Identified Bugs, Root Causes & Required Fixes

### Bug 1: `env_loader.php` Never Loaded in `database.php` / `cors.php` (Critical)
- **Root Cause:** `HostelSaathi_Deployment/public_root/config/env_loader.php` existed to parse `.env` on Hostinger shared hosting, but was never `require_once`d in `config/database.php` or `config/cors.php`, and was absent from `backend/config/`. As a result, `getenv('HS_DB_PASS')` returned `false` on Hostinger even when `.env` was present, causing all DB-backed endpoints (`login.php`, `profile.php`, `hostels/list.php`) to fail with HTTP 500 `Database connection failed`.
- **Affected Files:**
  - `backend/config/env_loader.php` (missing)
  - `backend/config/database.php`
  - `backend/config/cors.php`
  - `HostelSaathi_Deployment/public_root/config/database.php`
  - `HostelSaathi_Deployment/public_root/config/cors.php`
- **Required Fix:** Add `backend/config/env_loader.php` and `require_once __DIR__ . '/env_loader.php';` at the top of `cors.php` and `database.php` (without overwriting Docker-provided environment variables).

### Bug 2: `login.php` Empty Phone Match & Input Validation Gaps
- **Root Cause:** `login.php` executed `WHERE email = ? OR phone = ?` using `preg_replace('/[^0-9+]/', '', $identifier)` for the phone parameter. When an email without digits was supplied, the phone parameter became `''`, risking an unintended match if any row had an empty `phone`. Additionally, malformed email inputs (containing `@` but failing `FILTER_VALIDATE_EMAIL`) were not rejected with a 422 validation error before querying, and `$_SESSION['csrf_token']` was not rotated upon login.
- **Affected Files:** `backend/api/auth/login.php`
- **Required Fix:** Distinguish email (`strpos($identifier, '@') !== false`) vs phone queries; validate email format; avoid querying `phone = ''`; rotate CSRF token and set session timestamps (`last_activity`, `session_created_at`) on login.

### Bug 3: Missing Server-Side Session Expiration & Stale Role Trust
- **Root Cause:** `cors.php` set a 7-day session cookie (`lifetime => 86400 * 7`), but PHP's default `session.gc_maxlifetime` is 1440s and no server-side idle/absolute expiration timestamp was enforced. Moreover, `middleware/auth.php` (`getCurrentUser()`) trusted `$_SESSION['user_role']` without verifying against the `users` table or checking session expiry, and `profile.php` did not destroy stale sessions when a user record no longer existed.
- **Affected Files:** `backend/config/cors.php`, `backend/middleware/auth.php`, `backend/api/auth/profile.php`, `backend/api/auth/register.php`, `backend/api/auth/otp-verify.php`
- **Required Fix:** Enforce server-side idle timeout (e.g. 24h) and absolute session lifetime (7 days), set `session.gc_maxlifetime`, validate active user & current role from DB in `requireAuth()` / `getCurrentUser()`, and destroy invalid/expired sessions cleanly.

### Bug 4: `cors.php` Emitted `http://localhost:5173` Header on Empty `Origin`
- **Root Cause:** `elseif ($origin === '') { header('Access-Control-Allow-Origin: http://localhost:5173'); }` sent a localhost CORS header on same-origin production requests.
- **Affected Files:** `backend/config/cors.php`, `HostelSaathi_Deployment/public_root/config/cors.php`
- **Required Fix:** Only emit `Access-Control-Allow-Origin` when `$origin` is non-empty and matches `$allowedOrigins`. Do not emit wildcard `*` with credentials.

### Bug 5: `logout.php` Cookie Attributes & Frontend `AuthContext.logout()` Error Handling
- **Root Cause:** `logout.php` used positional `setcookie()` without `samesite => 'Lax'`. In `AuthContext.jsx`, `logout()` awaited `api.post('/auth/logout.php')` without `try ... finally`, leaving React `user` state authenticated if the logout request failed or session was already expired.
- **Affected Files:** `backend/api/auth/logout.php`, `frontend/src/context/AuthContext.jsx`
- **Required Fix:** Use array-options `setcookie()` with `samesite` in `logout.php`; wrap `AuthContext.logout()` in `try ... finally` to always clear `user`, notifications, polling, and CSRF token.

### Bug 6: Frontend Expired-Session Handling, Duplicate Submit Guard & Role Redirects
- **Root Cause:**
  - `api.js` did not notify `AuthContext` when a protected API returned `401` (expired session), leaving stale authenticated UI in React until manual refresh.
  - `LoginPage.jsx` lacked an early `if (submitting) return;` guard in `handlePasswordSubmit` and lacked client-side email format validation.
  - `ProtectedRoute.jsx` redirected role-mismatched users to `/home` instead of their actual role dashboard (`/admin`, `/owner`, `/dashboard`).
- **Affected Files:** `frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/pages/LoginPage.jsx`, `frontend/src/components/ProtectedRoute.jsx`
- **Required Fix:** Dispatch a custom `hs:unauthorized` event from `api.js` on `401` from protected endpoints (excluding auth login/register/profile/change-password) so `AuthContext` clears expired state; add duplicate-submit & validation guards in `LoginPage.jsx`; redirect unauthorized roles to their role-appropriate dashboard in `ProtectedRoute.jsx`.

### Bug 7: Docker Container & Deployment Sync Drift
- **Root Cause:** `Dockerfile.backend` copies `backend/` at image build time (only `uploads` is volume-mounted). Local edits to `backend/` do not take effect in the running `hostelsaathi-backend` container until `docker cp` or `docker compose up -d --build backend` is run.
- **Affected Files:** `docker-compose.yml`, `backend/`, `HostelSaathi_Deployment/public_root/`

---

## 3. Security Risks Summary

| Risk | Severity | Status |
|------|----------|--------|
| Missing `env_loader.php` causing DB failure / reliance on empty fallback password | High | To be fixed |
| Unbounded session lifetime without server-side expiry or DB role re-check | Medium | To be fixed |
| Empty-phone fallback match in `login.php` | Medium | To be fixed |
| Localhost `Access-Control-Allow-Origin` emitted on same-origin requests | Low | To be fixed |
| Stale client auth state on 401 expired session / failed logout | Medium | To be fixed |
| `rate_limit.php` falls back to per-session counters when APCu is absent (bypassable if cookies dropped) | Low | Documented (APCu enabled in Docker; Hostinger depends on PHP APCu) |

---

## 4. Database Schema Compatibility (`users` table)

Verified in `database/hostelsaathi.sql`:
- `id` `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY`
- `full_name` `VARCHAR(120) NOT NULL`
- `email` `VARCHAR(160) NOT NULL UNIQUE`
- `phone` `VARCHAR(20) NOT NULL UNIQUE`
- `password` `VARCHAR(255) NOT NULL` (bcrypt hashes verified with `password_verify()`)
- `role` `ENUM('student', 'professional', 'owner', 'admin') NOT NULL DEFAULT 'student'`
- `preferred_language` `VARCHAR(10) NOT NULL DEFAULT 'en'`
- `profile_image` `VARCHAR(255) DEFAULT NULL`
- `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`

No destructive or schema-breaking changes are required. Existing roles (`student`, `professional`, `owner`, `admin`) will be preserved intact.
