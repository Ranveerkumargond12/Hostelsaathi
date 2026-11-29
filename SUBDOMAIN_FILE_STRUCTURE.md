# HostelSaathi – Subdomain File Structure & Deployment Map
**Target URL:** `https://hostelsaathi.binakamke.com/`

## 1. Local Source → Deployment Package Mapping

| Local Source Path | Package Path (`HOSTINGER_SUBDOMAIN_DEPLOYMENT/`) | Target on Hostinger |
|---|---|---|
| `frontend/dist/` (built with `--mode hostinger`) | `frontend_dist/` | `<subdomain_root>/` |
| `backend/api/` | `backend/api/` | `<subdomain_root>/api/` |
| `backend/config/` (excl. local secrets) | `backend/config/` | `<subdomain_root>/config/` |
| `backend/middleware/` | `backend/middleware/` | `<subdomain_root>/middleware/` |
| `backend/services/` | `backend/services/` | `<subdomain_root>/services/` |
| `backend/templates/` | `backend/templates/` | `<subdomain_root>/templates/` |
| `backend/utils/` | `backend/utils/` | `<subdomain_root>/utils/` |
| `backend/uploads/.htaccess` | `backend/uploads/.htaccess` | `<subdomain_root>/uploads/.htaccess` |
| `PRODUCTION_DATABASE_MIGRATION.sql` | `database/PRODUCTION_DATABASE_MIGRATION.sql` | Import via phpMyAdmin |
| `.env.subdomain.template` | `configuration/.env.subdomain.template` | `../hostelsaathi-config/.env` (chmod 600) |
| `docker-compose.yml`, `Dockerfile.*`, `nginx.conf` | *(Excluded)* | **Not uploaded** |

## 2. Target Server Layout (Inside & Above `<subdomain_root>`)

```text
<parent_dir>/
├── hostelsaathi-config/
│   └── .env                       # chmod 600 (DB, Razorpay test keys, SMTP)
└── <subdomain_root>/              # Document root for hostelsaathi.binakamke.com
    ├── index.html                 # React SPA entry (same-origin /api)
    ├── sw.js                      # Web Push service worker
    ├── .htaccess                  # HTTPS 301, SPA fallback, security headers, gzip
    ├── assets/                    # Vite hashed JS/CSS chunks
    ├── api/                       # All PHP REST endpoints
    ├── config/                    # Blocked from HTTP via .htaccess
    ├── middleware/                # Blocked from HTTP via .htaccess
    ├── services/                  # Blocked from HTTP via .htaccess
    ├── templates/                 # Blocked from HTTP via .htaccess
    ├── utils/                     # Blocked from HTTP via .htaccess
    └── uploads/                   # chmod 755
        └── .htaccess              # Blocks PHP/script execution
```
