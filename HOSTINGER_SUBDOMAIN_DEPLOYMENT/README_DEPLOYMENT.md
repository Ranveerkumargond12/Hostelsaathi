# HostelSaathi – Subdomain Deployment Package
**Target URL:** `https://hostelsaathi.binakamke.com/`

## Package Contents
- `frontend_dist/` — Built React + Vite production bundle (`index.html`, `assets/`, `sw.js`, `.htaccess`)
- `backend/` — Core PHP APIs (`api/`, `config/`, `middleware/`, `services/`, `templates/`, `utils/`, `uploads/.htaccess`)
- `database/` — fresh-install schema, inspection SQL, and incremental migrations (do not run demo seed migrations on production)
- `configuration/` — `.env.subdomain.template` + `subdomain.htaccess`
- `deployment_scripts/` — `verify_subdomain_package.ps1` + `post_deploy_smoke_test.mjs`

## Quick Upload Order (Manual in Hostinger hPanel)
1. **Verify Subdomain Document Root** in hPanel → Domains → Subdomains (`hostelsaathi.binakamke.com`).
2. **Backup** any existing files in that document root and export existing `u798858760_hostelsaathi` database.
3. **Upload `frontend_dist/*`** (including `.htaccess`) directly into the subdomain document root.
4. **Upload `backend/*`** into the same subdomain document root (so `api/`, `config/`, `middleware/`, `services/`, `templates/`, `utils/`, `uploads/` sit alongside `index.html` and `assets/`).
5. **Create `../hostelsaathi-config/.env`** (one level above the subdomain root) from `configuration/.env.subdomain.template` with real DB password, `rzp_test_...` Razorpay keys, and SMTP credentials (`chmod 600`).
6. **Database:** for an existing installation, back up the database and apply `database/009_room_quantity_booking.sql` once in phpMyAdmin. For a fresh installation, use `database/PRODUCTION_DATABASE_MIGRATION.sql` after inspecting the target schema. Do not run `010_demo_owner_hostels.sql` on production; it creates public demo listings.
7. **Enable SSL** for `hostelsaathi.binakamke.com` in hPanel and run `node deployment_scripts/post_deploy_smoke_test.mjs`.

See `HOSTINGER_SUBDOMAIN_DEPLOYMENT_GUIDE.md` in the project root for the full step-by-step guide.
