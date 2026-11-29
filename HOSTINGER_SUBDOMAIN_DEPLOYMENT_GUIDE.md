# HostelSaathi – Hostinger Subdomain Deployment Guide
**Target Production URL:** `https://hostelsaathi.binakamke.com/`  
**Deployment Type:** Hostinger Shared PHP/MySQL Hosting (Subdomain)  
**Package Location:** `c:\Hostel Sathi\HOSTINGER_SUBDOMAIN_DEPLOYMENT\`

---

## 1. Pre-Deployment Requirements & Compatibility

- **PHP Version:** 8.1+ (8.2 recommended in Hostinger hPanel → Advanced → PHP Configuration)
- **Required Extensions:** `pdo_mysql`, `json`, `mbstring`, `openssl`, `curl`, `fileinfo`, `gd`, `session`
- **Database:** MySQL 8.0 / MariaDB (InnoDB, `utf8mb4_unicode_ci`)
- **Docker Compose:** Not used on Hostinger; local Docker files (`docker-compose.yml`, `Dockerfile.*`, `nginx.conf`) remain local-only.

---

## 2. Manual Steps in Hostinger hPanel (Required Before Upload)

### Step A: Verify the Actual Subdomain Document Root
1. Log in to **Hostinger hPanel** → **Domains** → **Subdomains**.
2. Locate `hostelsaathi.binakamke.com` and note its **exact Document Root** (commonly `/home/u798858760/domains/binakamke.com/public_html/hostelsaathi` or `/home/u798858760/public_html/hostelsaathi` — do **not** assume; check hPanel).
3. If the directory already contains existing files or a placeholder `index.html`, download/compress a backup first.

### Step B: Backup & Inspect Existing Database
1. Open **Hostinger hPanel → Databases → Management** and confirm the exact database name and username (`u798858760_hostelsaathi` or `u798858760_hostelsathi`).
2. Open **phpMyAdmin**, select that database, and **Export** a full `.sql` backup before making any changes.
3. Run `HOSTINGER_SUBDOMAIN_DEPLOYMENT\database\inspect_hostinger_db.sql` in the SQL tab to inspect existing tables, foreign keys, and indexes.

### Step C: Apply Additive Database Migration
1. In phpMyAdmin (with your database selected), import `HOSTINGER_SUBDOMAIN_DEPLOYMENT\database\PRODUCTION_DATABASE_MIGRATION.sql`.
2. This script uses `CREATE TABLE IF NOT EXISTS` and `INSERT IGNORE INTO` (for `cities`, `facilities`, `platform_settings` only). It **never** drops tables or deletes existing data, and excludes demo users/test bookings.
3. Create a fresh production admin user (never use `Password@123` in production).

### Step D: Configure `.env` Outside the Subdomain Public Root
1. Using File Manager or SFTP, create `hostelsaathi-config/.env` **one level above** the subdomain document root (e.g., if root is `.../public_html/hostelsaathi`, place it in `.../public_html/hostelsaathi-config/.env` or `/home/u798858760/domains/binakamke.com/hostelsaathi-config/.env` — `env_loader.php` checks `dirname(__DIR__, 2) . '/hostelsaathi-config/.env'` first, then `dirname(__DIR__) . '/.env'`).
2. Copy contents from `HOSTINGER_SUBDOMAIN_DEPLOYMENT\configuration\.env.subdomain.template`.
3. Fill in real `HS_DB_NAME`, `HS_DB_USER`, `HS_DB_PASS`, `RAZORPAY_KEY_ID` (**keep `rzp_test_...` for initial verification**), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and SMTP credentials.
4. Set `.env` file permissions to `600`.

### Step E: Upload Subdomain Application Files
1. Upload everything inside `HOSTINGER_SUBDOMAIN_DEPLOYMENT\frontend_dist\` (including `.htaccess`, `index.html`, `sw.js`, `assets/`) directly into the `hostelsaathi.binakamke.com` document root.
2. Upload everything inside `HOSTINGER_SUBDOMAIN_DEPLOYMENT\backend\` (`api/`, `config/`, `middleware/`, `services/`, `templates/`, `utils/`, `uploads/`) into the **same** document root so `/api/...` resolves on `https://hostelsaathi.binakamke.com/api/...`.
3. Set `uploads/` folder permissions to `755` (`uploads/.htaccess` blocks PHP execution).

### Step F: SSL, Webhook & Post-Deploy Verification
1. In hPanel → **Security → SSL**, ensure Let's Encrypt SSL is active for `hostelsaathi.binakamke.com`.
2. In Razorpay Dashboard (Test Mode), set webhook URL to `https://hostelsaathi.binakamke.com/api/payments/webhook.php`.
3. Run `node HOSTINGER_SUBDOMAIN_DEPLOYMENT\deployment_scripts\post_deploy_smoke_test.mjs` and complete `DEPLOYMENT_TEST_REPORT.md`.
