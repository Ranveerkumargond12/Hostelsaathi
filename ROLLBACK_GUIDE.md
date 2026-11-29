# HostelSaathi – Production Rollback Guide

If a Hostinger deployment introduces a critical defect, follow these steps to restore service safely without losing user data.

## 1. Application Rollback (Frontend & PHP Backend)
1. Before every deployment, archive the previous `public_html/` contents as `public_html_backup_YYYYMMDD.zip` in Hostinger File Manager (or outside `public_html/`).
2. To roll back code:
   - Rename current `public_html/` to `public_html_failed/` (never delete immediately so `uploads/` is preserved).
   - Restore `public_html_backup_YYYYMMDD.zip` into `public_html/`.
   - Copy `public_html_failed/uploads/` into `public_html/uploads/` so newly uploaded images are not lost.
3. Verify `https://YOUR_DOMAIN.com/` and `https://YOUR_DOMAIN.com/api/index.php` return HTTP `200`.

## 2. Database Rollback
1. **Only** roll back the database if a migration caused schema corruption.
2. In Hostinger phpMyAdmin, export the current state first for forensics.
3. Import the pre-deployment `backup_YYYYMMDD_HHMM.sql` snapshot into the database.

## 3. Payment Safety During Rollback
- If payment issues occur, temporarily switch `RAZORPAY_KEY_ID` back to `rzp_test_...` or pause checkout in `../hostelsaathi-config/.env` while investigating.
- Check `payment_audit_logs` and `webhook_events` tables before re-enabling live payments.
