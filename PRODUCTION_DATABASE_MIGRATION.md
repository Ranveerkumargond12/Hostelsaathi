# HostelSaathi – Production Database Migration Guide
**Target Subdomain:** `https://hostelsaathi.binakamke.com/`  
**Migration SQL:** `HOSTINGER_SUBDOMAIN_DEPLOYMENT/database/PRODUCTION_DATABASE_MIGRATION.sql`  
**Inspection SQL:** `HOSTINGER_SUBDOMAIN_DEPLOYMENT/database/inspect_hostinger_db.sql`

---

## 1. Existing Hostinger Database Note
- Confirm the exact database name in **Hostinger hPanel → Databases → Management** before importing (`u798858760_hostelsaathi` vs `u798858760_hostelsathi`).
- Live inspection of the Hostinger database is **NOT TESTED** from this local environment because no live hPanel/SSH/MySQL credentials are available here.

## 2. Safety Guarantees in `PRODUCTION_DATABASE_MIGRATION.sql`
- **No `DROP DATABASE` / `CREATE DATABASE`** statements
- **No `DROP TABLE`** statements (uses `CREATE TABLE IF NOT EXISTS` for all 21 tables)
- **No `LOCK TABLES`** statements (compatible with shared hosting privileges)
- **All 26 foreign keys & Phase 7 composite indexes** preserved (`InnoDB`, `utf8mb4_unicode_ci`)
- **Required seed data only:** `INSERT IGNORE INTO` for `cities`, `facilities`, and `platform_settings` (`commission_percentage = 10.00`)
- **Excludes** all development demo users, sample hostels, and test bookings/payments

## 3. Step-by-Step Migration Procedure
1. **Backup First:** In phpMyAdmin, select the target database → **Export** → SQL → Save locally.
2. **Inspect Existing Schema:** Run `inspect_hostinger_db.sql` to check if any tables already exist.
   - If the database is empty: import `PRODUCTION_DATABASE_MIGRATION.sql` directly.
   - If base tables already exist from an earlier phase: `CREATE TABLE IF NOT EXISTS` will create missing tables (e.g., `payments`, `commission_transactions`, `owner_payouts`, `webhook_events`, `payment_audit_logs`, `push_subscriptions`, `notification_delivery_logs`, `notification_announcements`). If an existing table (like `bookings` or `notifications`) is missing newer columns from `002_payments_and_commissions.sql` or `003_notifications_and_communication.sql`, apply only the missing `ALTER TABLE ... ADD COLUMN` statements from `database/migrations/` after comparing with `inspect_hostinger_db.sql`.
3. **Verify Post-Import:** Re-run `inspect_hostinger_db.sql` and confirm **21 tables**, **26 foreign keys**, and intact existing rows.
4. **Create Production Admin:** Register a user and promote via SQL `UPDATE users SET role='admin' WHERE email='your_admin@binakamke.com';` (or insert with a strong bcrypt hash).
