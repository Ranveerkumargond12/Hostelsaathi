# HostelSaathi – Hostinger Shared Hosting Deployment Guide

**Package Directory:** `c:\Hostel Sathi\hostinger-deploy\`  
**Deployment Status:** Package built and verified locally; live Hostinger upload & production smoke tests are **NOT TESTED** (pending Hostinger hPanel credentials & domain).

---

## 1. Hostinger Compatibility Audit

| Requirement | Hostinger Shared Hosting Support | Status |
|---|---|---|
| PHP Version | PHP `8.2` (selectable in hPanel -> Advanced -> PHP Configuration) | **PASS** (codebase compatible) |
| PHP Extensions | `pdo_mysql`, `openssl`, `curl`, `gd`, `fileinfo`, `mbstring`, `json` | **PASS** |
| MySQL | MySQL 8.0 / MariaDB (`utf8mb4_unicode_ci`) | **PASS** |
| Apache `mod_rewrite`, `mod_headers`, `mod_deflate`, `mod_expires` | Enabled by default on Hostinger LiteSpeed/Apache | **PASS** |
| Docker Dependencies Removed | Replaced Docker env injection with `config/env_loader.php`; replaced Nginx config with `public_html/.htaccess`; same-origin `/api` build | **PASS** |

---

## 2. Deployment Directory Structure

Upload from `c:\Hostel Sathi\hostinger-deploy\`:

```text
/home/uXXXXXXXXX/
├── hostelsaathi-config/
│   └── .env                    (Rename from .env.production.template; chmod 600)
└── domains/YOUR_DOMAIN.com/public_html/
    ├── index.html              (Built React SPA)
    ├── sw.js                   (Push notification service worker)
    ├── .htaccess               (HTTPS redirect, SPA routing, security headers, gzip, cache)
    ├── assets/                 (Hashed Vite JS/CSS chunks)
    ├── api/                    (All PHP REST endpoints + index.php)
    ├── config/                 (Blocked via .htaccess; reads ../hostelsaathi-config/.env)
    ├── middleware/             (Blocked via .htaccess)
    ├── services/               (Blocked via .htaccess)
    ├── templates/              (Blocked via .htaccess)
    ├── utils/                  (Blocked via .htaccess)
    └── uploads/
        ├── .htaccess           (Disables PHP execution inside uploads/)
        ├── hostels/            (chmod 755)
        └── profiles/           (chmod 755)
```

---

## 3. Step-by-Step Deployment Instructions

### Step A: Create MySQL Database in Hostinger hPanel
1. Go to **hPanel -> Databases -> Management**.
2. Create a new MySQL database and user (e.g. `uXXXXXXXXX_hostelsathi`).
3. Open **phpMyAdmin** for that database and import `hostinger-deploy/database/hostelsaathi_production_schema.sql`.
4. Create your first Admin user via SQL or register via `/register` and promote via phpMyAdmin (`UPDATE users SET role='admin' WHERE email='...'`).

### Step B: Configure Environment Variables Outside `public_html`
1. Create folder `hostelsaathi-config/` one level above `public_html` (in `/home/uXXXXXXXXX/` or `/home/uXXXXXXXXX/domains/YOUR_DOMAIN.com/`).
2. Upload `hostinger-deploy/hostelsaathi-config/.env.production.template` as `.env` inside `hostelsaathi-config/`.
3. Fill in `HS_DB_NAME`, `HS_DB_USER`, `HS_DB_PASS`, `CORS_ALLOWED_ORIGIN`, `RAZORPAY_*`, `SMTP_*`, and `VAPID_*`.
4. Set permissions to `600` (`chmod 600 .env`).

### Step C: Upload `public_html/` Contents
1. Upload everything inside `hostinger-deploy/public_html/` into your domain's `public_html/` via Hostinger File Manager or SFTP/SSH.
2. Verify `uploads/hostels/` and `uploads/profiles/` have `755` permissions and `uploads/.htaccess` is present.

### Step D: Domain & SSL in Hostinger hPanel
1. Ensure domain DNS `A` record points to Hostinger IP.
2. Go to **hPanel -> Security -> SSL** and install/activate **Free Lifetime SSL (Let's Encrypt)** with **Force HTTPS** enabled.
3. Verify `https://YOUR_DOMAIN.com/api/index.php` returns JSON `{"success":true,"app":"HostelSaathi REST API",...}`.
4. Configure Razorpay Dashboard webhook URL to: `https://YOUR_DOMAIN.com/api/payments/webhook.php` (events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`).
