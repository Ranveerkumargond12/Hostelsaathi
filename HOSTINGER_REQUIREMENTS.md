# HostelSaathi – Hostinger Hosting Requirements & Compatibility Audit
## Phase 10: Shared PHP Hosting Readiness

**Date:** 2026-11-28  
**Target Platform:** Hostinger Shared PHP Hosting (hPanel / LiteSpeed or Apache)  
**Local Dev Environment:** Docker Compose (unchanged for local development)

---

## 1. PHP Version & Extensions Compatibility

| Requirement | Required by HostelSaathi | Hostinger Support | Status |
|---|---|---|---|
| **PHP Version** | PHP 8.1+ (developed on PHP 8.2; uses `str_starts_with`, typed properties, `??`) | PHP 8.1 / 8.2 / 8.3 selectable in hPanel | ✅ COMPATIBLE |
| `pdo_mysql` | Required for all MySQL queries (`backend/config/database.php`) | Enabled by default | ✅ COMPATIBLE |
| `json` | Required for REST API payloads (`json_encode` / `json_decode`) | Built-in (PHP 8.x core) | ✅ COMPATIBLE |
| `mbstring` | Required for UTF-8 / multi-language sanitization | Enabled by default | ✅ COMPATIBLE |
| `openssl` | Required for `random_bytes()`, HMAC-SHA256, SMTP TLS, VAPID | Enabled by default | ✅ COMPATIBLE |
| `curl` | Required for Razorpay Orders API & optional WhatsApp Cloud API | Enabled by default | ✅ COMPATIBLE |
| `fileinfo` | Required for secure MIME-type validation on hostel image uploads | Enabled by default | ✅ COMPATIBLE |
| `session` | Required for PHP session auth & CSRF token storage | Enabled by default | ✅ COMPATIBLE |
| `apcu` (Optional) | Used by `rate_limit.php` if available; falls back to session-based rate limiting | Often disabled on shared hosting | ⚠️ FALLBACK READY |

---

## 2. MySQL / MariaDB Compatibility

| Requirement | HostelSaathi Schema | Hostinger Support | Status |
|---|---|---|---|
| Engine | `InnoDB` across all 21 tables | Supported (default) | ✅ COMPATIBLE |
| Charset / Collation | `utf8mb4` / `utf8mb4_unicode_ci` | Supported | ✅ COMPATIBLE |
| Foreign Keys | 26 foreign key constraints | Supported on InnoDB | ✅ COMPATIBLE |
| Fulltext Index | `FULLTEXT KEY idx_hostels_fulltext` on `hostels` | Supported on InnoDB (MySQL 5.6+ / MariaDB 10.0.5+) | ✅ COMPATIBLE |
| Shared Hosting Privileges | No `CREATE DATABASE`, no `LOCK TABLES`, no `DROP TABLE` in migration SQL | Matches shared DB user privileges | ✅ COMPATIBLE |
| `MYSQL_PWD` / Docker DB | Docker-only; Hostinger uses `hostelsaathi-config/.env` via `env_loader.php` | N/A on Hostinger | ✅ SEPARATED |

---

## 3. Apache / `.htaccess` & Frontend Compatibility

| Feature | Implementation in `hostinger-deploy/public_html/.htaccess` | Hostinger Support | Status |
|---|---|---|---|
| **SPA Routing (React Router)** | `RewriteRule ^ /index.html [L]` fallback for non-file/non-dir routes | `mod_rewrite` enabled by default | ✅ COMPATIBLE |
| **API Routing Exclusion** | `RewriteRule ^api/ - [L]` ensures `/api/*.php` bypasses SPA fallback | `mod_rewrite` | ✅ COMPATIBLE |
| **Same-Origin API Base URL** | Built with `VITE_API_BASE_URL=` (`--mode hostinger`) → `/api` | Same domain, zero CORS issues | ✅ VERIFIED |
| **HTTPS Enforcement** | `RewriteCond %{HTTPS} off` + `X-Forwarded-Proto` check → 301 redirect | Supported (Hostinger SSL) | ✅ COMPATIBLE |
| **Directory Listing Off** | `Options -Indexes -MultiViews` | Supported | ✅ COMPATIBLE |
| **Sensitive File Protection** | `<FilesMatch "\.(env\|sql\|log\|ini\|bak\|sh\|md)$">` + `config\|middleware\|services\|templates\|utils` blocked | Supported | ✅ COMPATIBLE |
| **Upload Execution Block** | `uploads/.htaccess` disables PHP engine & denies script extensions | Supported | ✅ COMPATIBLE |
| **Gzip Compression** | `mod_deflate` rules for HTML, CSS, JS, JSON, SVG | Supported | ✅ COMPATIBLE |
| **Static Asset Caching** | `mod_expires` 1 year for CSS/JS, 30 days for images | Supported | ✅ COMPATIBLE |
| **PHP Limits** | `upload_max_filesize 10M`, `post_max_size 20M`, `display_errors Off` | Also configurable in hPanel PHP Options | ✅ COMPATIBLE |

> [!NOTE]
> `frontend/nginx.conf`, `Dockerfile.backend`, `Dockerfile.frontend`, and `docker-compose.yml` are **Docker-only** and are **NOT** uploaded to Hostinger. They remain untouched in the repository root for local development.

---

## 4. Missing Requirements & External Dependencies

1. **Hostinger Account Credentials (Missing):** Target domain name, hPanel access, MySQL database name/user/password.
2. **SSL Certificate (Post-DNS):** Must be activated in hPanel (Let's Encrypt free SSL) after domain points to Hostinger.
3. **SMTP Email Credentials (Missing):** Hostinger Email mailbox (e.g., `no-reply@yourdomain.com`) or external SMTP credentials.
4. **Razorpay Live Keys (Blocked on KYC):** Keep `rzp_test_...` until merchant KYC is complete and go-live is authorized.
5. **Initial Admin Account (Post-Migration):** Because demo accounts are excluded from `PRODUCTION_DATABASE_MIGRATION.sql`, a fresh production admin user must be created after DB import (with a strong password, never `Password@123`).
6. **Optional VAPID & WhatsApp Keys:** Generate VAPID keys if browser push notifications are desired; configure Meta Cloud API only if WhatsApp alerts are needed.
