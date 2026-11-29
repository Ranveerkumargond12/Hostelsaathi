# HostelSaathi – Manual Hostinger Upload Package
**Target Subdomain:** `https://hostelsaathi.binakamke.com/`

> [!IMPORTANT]
> **Do not upload `private_configuration/` or `database_reference/` into your public web root.**

---

## 1. Folder Overview

| Folder | What It Contains | Where to Upload on Hostinger |
|---|---|---|
| `public_root/` | React build (`index.html`, `assets/`, `sw.js`, `.htaccess`), `api/` PHP endpoints, and protected PHP support folders (`config/`, `middleware/`, `services/`, `templates/`, `utils/`, `uploads/`) | Upload **contents** of `public_root/` directly into the `hostelsaathi.binakamke.com` document root (verify exact path in **hPanel → Domains → Subdomains**) |
| `private_configuration/` | `.env.subdomain.template` and setup guide | Create `../hostelsaathi-config/.env` **one level above** the subdomain document root (`chmod 600`) |
| `database_reference/` | `HOSTINGER_MIGRATION_SAFE_FINAL.sql` & `inspect_hostinger_db.sql` | **Reference only — do NOT upload.** Your `u798858760_hostelsaathi` migration is already handled; do not re-import unless explicitly needed |

---

## 2. Exact Upload & Permission Checklist

1. **Verify Subdomain Document Root:** Check **hPanel → Domains → Subdomains → `hostelsaathi.binakamke.com`**. Back up any existing files first.
2. **Upload `public_root/*`:** Upload all files and folders inside `public_root/` (including the hidden `.htaccess` file and `uploads/.htaccess`) into the subdomain document root.
   - Note: `api/` contains all REST endpoints (`/api/auth/login.php`, `/api/hostels/list.php`, etc.), while `config/`, `middleware/`, `services/`, `templates/`, `utils/` sit at the document root so `require_once` relative paths resolve and `.htaccess` blocks direct HTTP access to them.
3. **Set Permissions:**
   - `uploads/` directory: **`755`**
   - `../hostelsaathi-config/.env`: **`600`**
   - `.htaccess` and `.php` files: **`644`**
4. **Enable SSL:** In **hPanel → Security → SSL**, activate Let's Encrypt SSL for `hostelsaathi.binakamke.com`.
5. **Security Precautions:**
   - Never upload `.env`, `.sql`, or backup archives inside `public_root/`.
   - Immediately change the default `Password@123` password on `admin@hostelsaathi.in` (and any demo accounts) once live.
   - Keep Razorpay in **test mode** (`rzp_test_...`) until KYC and smoke testing are complete.
