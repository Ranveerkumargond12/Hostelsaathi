# HostelSaathi – Hostinger Final Deployment Package Guide
## Phase 10: Production Package Structure & Setup

**Date:** 2026-11-28  
**Deployment Package Location:** `c:\Hostel Sathi\hostinger-deploy\`  
**Root Migration SQL:** `c:\Hostel Sathi\PRODUCTION_DATABASE_MIGRATION.sql`  
**Root Env Example:** `c:\Hostel Sathi\PRODUCTION_ENV_EXAMPLE.txt`  

> [!IMPORTANT]
> **Nothing has been uploaded or deployed yet.** Docker configuration (`docker-compose.yml`, `Dockerfile.*`) remains untouched for local development.

---

## 1. Deployment Package Directory Structure

```text
c:\Hostel Sathi\hostinger-deploy\
├── hostelsaathi-config\                  # Upload ONE LEVEL ABOVE public_html/
│   └── .env.production.template          # Rename to .env on server (chmod 600)
│
├── database\
│   └── hostelsaathi_production_schema.sql # Identical to PRODUCTION_DATABASE_MIGRATION.sql
│
└── public_html\                          # Upload CONTENTS into Hostinger public_html/
    ├── index.html                        # React production entry (built with --mode hostinger)
    ├── sw.js                             # Service Worker for Web Push
    ├── .htaccess                         # HTTPS redirect, SPA routing, security headers, gzip
    ├── assets\                           # Vite hashed JS/CSS chunks (baseURL = /api)
    ├── api\                              # Core PHP REST endpoints
    │   ├── contact.php
    │   ├── index.php
    │   ├── admin\
    │   ├── auth\
    │   ├── bookings\
    │   ├── favorites\
    │   ├── hostels\
    │   ├── notifications\
    │   ├── owner\
    │   ├── payments\
    │   ├── reviews\
    │   ├── rooms\
    │   └── search\
    ├── config\                           # Blocked from direct HTTP via .htaccess
    │   ├── cors.php                      # Env-driven CORS + secure session cookies
    │   ├── database.php                  # PDO connection (loads env_loader.php)
    │   ├── env_loader.php                # Reads ../hostelsaathi-config/.env
    │   ├── local.php
    │   └── razorpay.php                  # Env-driven Razorpay HMAC & order helpers
    ├── middleware\                       # Blocked from direct HTTP via .htaccess
    ├── services\                         # Blocked from direct HTTP via .htaccess
    ├── templates\                        # Blocked from direct HTTP via .htaccess
    ├── utils\                            # Blocked from direct HTTP via .htaccess
    └── uploads\                          # Hostels & profile uploads (chmod 755)
        └── .htaccess                     # Disables PHP/script execution inside uploads/
```

---

## 2. Production Fixes Applied During Phase 10 Preparation

1. **Same-Origin API Build Fix (`frontend/src/services/api.js` + `.env.hostinger`):**
   - Fixed `import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085'` → `?? 'http://localhost:8085'` so empty string `""` does not fall back to `localhost:8085`.
   - Rebuilt frontend with `npm run build -- --mode hostinger` and verified `localhost:8085` is completely absent from `hostinger-deploy/public_html/assets/index-*.js`.
2. **Production SQL Cleanup (`PRODUCTION_DATABASE_MIGRATION.sql`):**
   - Removed captured `mysqldump` stderr lines (`PROCESS privilege` warning) using `--no-tablespaces`.
   - Converted `DROP TABLE IF EXISTS` + `CREATE TABLE` to non-destructive `CREATE TABLE IF NOT EXISTS`.
   - Removed `LOCK TABLES` / `UNLOCK TABLES` for shared hosting compatibility.
   - Kept all 21 tables, 26 foreign keys, Phase 7 composite indexes, and clean seed data (`cities`, `facilities`, `platform_settings`) using `INSERT IGNORE INTO`.
   - Excluded all demo users, sample hostels, and test bookings/payments.
3. **CORS Hardening (`hostinger-deploy/public_html/config/cors.php`):**
   - Restricted the empty-Origin `http://localhost:5173` fallback header to local hosts only.

---

## 3. Payment & Notification Configuration Instructions

### 3.1 Razorpay (Keep Test Mode Initially)

1. In `../hostelsaathi-config/.env`, set your **Test Mode** keys first:
   ```ini
   RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID
   RAZORPAY_KEY_SECRET=YOUR_TEST_KEY_SECRET
   RAZORPAY_WEBHOOK_SECRET=YOUR_WEBHOOK_SECRET
   ```
2. In Razorpay Dashboard → Webhooks, register:
   - **URL:** `https://YOUR_DOMAIN.com/api/payments/webhook.php`
   - **Events:** `payment.captured`, `payment.failed`, `refund.processed`
   - **Secret:** Must match `RAZORPAY_WEBHOOK_SECRET` in `.env`.
3. **Do NOT switch to `rzp_live_...`** until Razorpay KYC is approved and you have completed test-mode smoke verification on the live domain.

### 3.2 SMTP Email (Hostinger Email or Custom SMTP)

1. Create an email account in hPanel → Emails (e.g., `no-reply@YOUR_DOMAIN.com`).
2. Add credentials to `../hostelsaathi-config/.env`:
   ```ini
   SMTP_HOST=smtp.hostinger.com
   SMTP_PORT=587
   SMTP_USER=no-reply@YOUR_DOMAIN.com
   SMTP_PASS=YOUR_MAILBOX_PASSWORD
   SMTP_ENCRYPTION=tls
   SMTP_FROM_EMAIL=no-reply@YOUR_DOMAIN.com
   SMTP_FROM_NAME=HostelSaathi
   ```

---

## 4. File Permissions on Hostinger

| Path | Permission | Reason |
|---|---|---|
| `../hostelsaathi-config/.env` | `600` | Owner read/write only; never web-readable |
| `public_html/uploads/` | `755` | Writable by PHP for hostel/profile image uploads |
| `public_html/.htaccess` | `644` | Readable by Apache |
| `public_html/api/**/*.php` | `644` | Standard PHP execution |
