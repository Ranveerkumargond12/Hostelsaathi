# HostelSaathi – Production Database Migration & Backup Guide

## 1. Fresh Production Import
1. Log into **Hostinger hPanel -> Databases -> phpMyAdmin**.
2. Select your newly created empty database (`uXXXXXXXXX_hostelsathi`) in the left sidebar.
3. Click **Import** and upload `hostinger-deploy/database/hostelsaathi_production_schema.sql`.
4. Verify all **22 tables** are created (`users`, `cities`, `hostels`, `rooms`, `hostel_images`, `facilities`, `hostel_facilities`, `bookings`, `payments`, `commission_transactions`, `owner_payouts`, `webhook_events`, `payment_audit_logs`, `platform_settings`, `favorites`, `reviews`, `notifications`, `push_subscriptions`, `notification_delivery_logs`, `notification_announcements`, `contact_messages`, plus `cities`/`facilities`/`platform_settings` seed data).
5. Note: Zero demo users, sample hostels, or test bookings are included.

## 2. Upgrading an Existing Production Database
1. **Mandatory Backup First:** In phpMyAdmin -> **Export** -> Quick/SQL -> save `backup_YYYYMMDD_HHMM.sql` locally.
2. Apply only incremental migrations (`database/migrations/002_*.sql` through `006_*.sql`) in order. Migration `005_room_photos_and_publishing.sql` adds room photos and publish status; migration `006_hostel_contact_and_location_details.sql` adds the additional property, contact, and location fields.
3. Never run `DROP TABLE` or `TRUNCATE` on production tables.

## 3. Automated Backups & Monitoring
- Enable **Hostinger Automated Weekly/Daily Backups** in hPanel -> Files -> Backups.
- Download a weekly copy of `/public_html/uploads/` alongside SQL exports.
- Monitor PHP error logs via Hostinger hPanel -> Advanced -> PHP Info / Error Logs (stored outside `public_html`).
- Configure UptimeRobot / BetterStack HTTP monitor on `https://YOUR_DOMAIN.com/api/index.php` (expect HTTP `200`).
