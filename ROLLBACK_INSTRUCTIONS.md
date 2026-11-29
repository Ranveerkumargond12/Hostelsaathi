# HostelSaathi – Subdomain Rollback Instructions
**Target Subdomain:** `https://hostelsaathi.binakamke.com/`

---

## 1. Pre-Deployment Backup (Take Before Uploading)
1. **Subdomain Files:** Archive/download existing files in the `hostelsaathi.binakamke.com` document root via Hostinger File Manager.
2. **Database:** Export the full existing Hostinger database (`u798858760_hostelsaathi`) in phpMyAdmin before running `PRODUCTION_DATABASE_MIGRATION.sql`.

---

## 2. Rollback Scenarios

### A. Frontend / PHP API Issues (No DB Changes)
1. Open Hostinger File Manager → navigate to the `hostelsaathi.binakamke.com` document root.
2. Restore the pre-deployment file backup (do **not** delete `uploads/` or `../hostelsaathi-config/.env`).
3. Clear browser cache (or CDN cache if enabled).

### B. HTTP 500 Caused by `.htaccess`
1. Rename `.htaccess` in the subdomain root to `.htaccess.bak`.
2. If Hostinger's LiteSpeed/PHP-FPM rejects `php_value` / `php_flag` inside `<IfModule mod_php.c>`, remove lines 9–15 from `.htaccess` and configure `upload_max_filesize`, `post_max_size`, and `display_errors = Off` in **hPanel → Advanced → PHP Configuration** instead.

### C. Database Migration Issue
1. In phpMyAdmin, select the database → **Import** the pre-deployment `.sql` backup taken in Section 1.
2. Verify existing records and table counts are restored.

### D. Payment Issues
1. Ensure `../hostelsaathi-config/.env` remains on `rzp_test_...` keys.
2. Never delete rows from `payments`, `commission_transactions`, or `payment_audit_logs`.
