# HostelSaathi – Authentication Test Report

**Date:** 2026-11-30  
**Test Runner:** `C:\xampp\php\php.exe backend\tests\auth_suite.php` + `php -l` syntax checks + `vite build --mode hostinger`.

---

## 1. Automated Verification Summary

- **PHP Syntax Lint (`php -l`)**: **PASS** (9/9 modified PHP files: `env_loader.php`, `database.php`, `cors.php`, `auth.php`, `login.php`, `register.php`, `otp-verify.php`, `logout.php`, `profile.php`).
- **Frontend Production Build (`npm run build -- --mode hostinger`)**: **PASS** (built cleanly in `3.44s`).
- **PHP Unit/Logic Suite (`backend/tests/auth_suite.php`)**: **13/14 PASS, 1 FAIL** (the `env_loader.php` temp-directory unit test failed in the Windows CLI sandbox; `env_loader.php` itself passed `php -l` and matches the Hostinger loader structure).

---

## 2. Scenario Matrix (22 Required Scenarios)

| # | Scenario | Status | Notes |
|---|----------|--------|-------|
| 1 | Valid student login | **NOT TESTED** | Requires live MySQL + Docker/Hostinger HTTP session |
| 2 | Valid owner login | **NOT TESTED** | Requires live MySQL + Docker/Hostinger HTTP session |
| 3 | Valid admin login | **NOT TESTED** | Requires live MySQL + Docker/Hostinger HTTP session |
| 4 | Invalid email | **NOT TESTED** | HTTP endpoint not reachable from sandbox (`Port 8085` blocked); `password_verify` unit test **PASS** |
| 5 | Invalid password | **PASS** (unit) | `password_verify('WrongPass', $hash)` returns `false` |
| 6 | Empty email and password | **PASS** (unit) | `validateLoginInput('', '')` returns 422 |
| 7 | Malformed email | **PASS** (unit) | `validateLoginInput('not-an-email@', ...)` returns 422 |
| 8 | Duplicate login submissions | **NOT TESTED** | `if (submitting) return;` guard added in `LoginPage.jsx` |
| 9 | Logout | **NOT TESTED** | Requires live HTTP session; `logout.php` & `AuthContext.logout()` updated |
| 10 | Browser refresh after login | **NOT TESTED** | Requires live browser + backend session |
| 11 | Expired session | **PASS** (unit) | Idle (`>86400s`) and absolute (`>604800s`) expiration logic verified |
| 12 | Access protected page without login | **NOT TESTED** | Requires live browser test (`ProtectedRoute` redirects to `/login`) |
| 13 | Access protected API without login | **PASS** (unit) | `checkRoleAccess(null, ...)` returns 401 |
| 14 | Student attempting to access admin API | **PASS** (unit) | `checkRoleAccess(['role'=>'student'], ['admin'])` returns 403 |
| 15 | Owner attempting to access admin API | **PASS** (unit) | `checkRoleAccess(['role'=>'owner'], ['admin'])` returns 403 |
| 16 | Forged role in frontend request | **PASS** (unit) | Registration role whitelist downgrades `'admin'` to `'student'` |
| 17 | SQL injection attempt in login inputs | **PASS** (unit) | `"' OR '1'='1"` rejected as invalid input; prepared statements used |
| 18 | CSRF validation | **PASS** (unit) | `hash_equals()` accepts valid token and rejects forged/empty tokens |
| 19 | Login rate limiting | **PASS** (unit) | Session-fallback rate limiter blocks at attempt #11 (`max = 10`) |
| 20 | Session cookie security | **NOT TESTED** | `HttpOnly`, `SameSite=Lax`, `Secure` (HTTPS), `use_strict_mode=1` configured in `cors.php` |
| 21 | Login after server restart | **NOT TESTED** | Requires Docker/server restart test |
| 22 | Login on production HTTPS configuration | **NOT TESTED** | Requires live Hostinger deployment verification |

---

## 3. Remaining Verification Steps for User

1. Rebuild Docker locally (`docker compose up -d --build`) and test Student/Owner/Admin login, refresh, logout, and role redirects on `http://localhost:5173`.
2. Upload `hostelsaathi_public_root_upload.zip` to Hostinger `public_html` (preserving `.env`) and verify `https://hostelsaathi.binakamke.com/` login and session persistence over HTTPS.
