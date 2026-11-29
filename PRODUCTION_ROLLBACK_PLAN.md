# HostelSaathi – Production Rollback Plan
## Phase 10: Safe Recovery & Rollback Procedures

**Date:** 2026-11-28  
**Applies to:** Hostinger Shared PHP Hosting (`public_html/` + MySQL)

---

## 1. Pre-Deployment Snapshot (Mandatory Before Any Change)

Before uploading new files or running migrations on an existing production environment:
1. **Database Backup:** Export current production MySQL database via hPanel → phpMyAdmin → Export (or Hostinger Backups).
2. **Files Backup:** Compress or download current `public_html/` and `hostelsaathi-config/.env` to a safe local folder.
3. **Record Current State:** Note the current `assets/index-*.js` hash and Razorpay mode (`test` vs `live`).

---

## 2. Rollback Triggers

Initiate rollback immediately if any of the following occur after deployment:
- Site returns HTTP 500 on `/` or `/api/*`
- Database connection errors appear after `.env` or schema changes
- Authentication/login or CSRF validation fails across browsers
- Payment order creation or signature verification fails
- Uploaded images or `/assets/*` return 404

---

## 3. Rollback Procedures

### Scenario A: Frontend / API Code Regression (No DB Change)

1. Open Hostinger File Manager (or SFTP).
2. Upload the previous `public_html/` backup archive and extract it (replacing `index.html`, `assets/`, and `api/`).
3. **Do NOT overwrite `public_html/uploads/` or `../hostelsaathi-config/.env`** unless those were corrupted.
4. Clear browser/CDN cache (Cloudflare Purge Everything, if used).
5. Verify homepage and `/api/hostels/list.php` return HTTP 200.

### Scenario B: `.htaccess` Causes 500 Internal Server Error

1. Rename `public_html/.htaccess` to `.htaccess.broken`.
2. Restore the previous `.htaccess` or temporarily remove `php_value` directives (some Hostinger PHP-FPM/LiteSpeed setups require setting upload limits in hPanel → PHP Configuration instead of `.htaccess`).
3. Reload `https://YOUR_DOMAIN.com` and verify HTTP 200.

### Scenario C: Database Migration Issue

1. Put the site in maintenance mode (temporarily serve a static `maintenance.html` via `.htaccess` or hPanel).
2. In Hostinger phpMyAdmin, select the production database.
3. Restore the pre-deployment `.sql` backup taken in Section 1 (or use Hostinger Panel → Backups → Restore Database).
4. Verify table count (21 tables) and row counts for `users`, `hostels`, `bookings`, `payments`.
5. Remove maintenance mode and verify login + booking flows.

### Scenario D: Payment Gateway Issue After Switching to Live Keys

1. Immediately revert `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `../hostelsaathi-config/.env` back to `rzp_test_...` keys (or temporarily disable checkout).
2. Inspect `payment_audit_logs` and `webhook_events` tables plus PHP error logs in hPanel.
3. Never delete rows from `payments` or `commission_transactions` during rollback.

---

## 4. Post-Rollback Verification

- [ ] Homepage loads over HTTPS with no console errors
- [ ] Login succeeds for existing user
- [ ] Hostel search returns expected listings
- [ ] Existing bookings and payments remain intact
- [ ] `.env` remains inaccessible via browser (HTTP 403/404)
