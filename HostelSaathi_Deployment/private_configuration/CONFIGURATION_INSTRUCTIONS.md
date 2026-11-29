# HostelSaathi – Private Configuration Instructions

## 1. Where to Upload `.env` on Hostinger
Upload `.env.subdomain.template` **outside** your subdomain's public document root as:
- **Primary path (Recommended):** `../hostelsaathi-config/.env` (one level above `public_root` on Hostinger, e.g., if your subdomain root is `/home/u798858760/domains/binakamke.com/public_html/hostelsaathi`, place `.env` at `/home/u798858760/domains/binakamke.com/public_html/hostelsaathi-config/.env`).
- **Fallback path (only if parent directory access is blocked by `open_basedir`):** inside the subdomain root as `.env` (protected from HTTP by `.htaccess` `<FilesMatch "\.(env|sql|log|ini|bak|sh|md)$">`).

`public_root/config/env_loader.php` automatically checks `../hostelsaathi-config/.env` first, then falls back to `.env`.

## 2. File Permissions
- Set `.env` permissions to **`600`** (`rw-------`) in Hostinger File Manager or SFTP.

## 3. Required Values to Fill In on the Server
- `HS_DB_HOST=127.0.0.1` (or `localhost` as shown in Hostinger hPanel)
- `HS_DB_NAME=u798858760_hostelsaathi`
- `HS_DB_USER=u798858760_hostelsaathi`
- `HS_DB_PASS=<your Hostinger MySQL password>`
- `FRONTEND_URL=https://hostelsaathi.binakamke.com`
- `CORS_ALLOWED_ORIGIN=https://hostelsaathi.binakamke.com`
- `RAZORPAY_KEY_ID=rzp_test_...` (**keep test mode until authorized for live**)
- `RAZORPAY_KEY_SECRET=<your Razorpay test secret>`
- `RAZORPAY_WEBHOOK_SECRET=<your Razorpay webhook secret>`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`
