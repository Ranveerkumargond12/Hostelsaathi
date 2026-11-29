# HostelSaathi — Docker Setup & Deployment Report

**Date:** 2026-11-28  
**Docker Version:** `29.9.3`  
**Docker Compose Version:** `v5.7.1`

---

## 1. Docker Environment & Architecture

| Component | Image / Base | Container Name | Port Mapping | Status |
|---|---|---|---|---|
| **Database** | `mysql:8.0` | `hostelsaathi-db` | Internal only (`3306/tcp` on `hostelsaathi_net`) | **PASS** (Healthy) |
| **Backend** | `php:8.2-apache` (`Dockerfile.backend`) | `hostelsaathi-backend` | `0.0.0.0:8085->80/tcp` | **PASS** (Healthy) |
| **Frontend** | `node:20-alpine` -> `nginx:1.27-alpine` (`Dockerfile.frontend`) | `hostelsaathi-frontend` | `0.0.0.0:5173->80/tcp` | **PASS** (Healthy) |
| **phpMyAdmin (Optional)** | `phpmyadmin:5.2` (profile `tools`) | `hostelsaathi-phpmyadmin` | `0.0.0.0:8086->80/tcp` | **NOT TESTED** (Optional profile) |

---

## 2. Configuration & Production Hardening Implemented

1. **Multi-Stage Production Frontend (`Dockerfile.frontend` + `frontend/nginx.conf`):**
   - Stage 1 builds the Vite production bundle (`npm ci` + `npm run build`) with build-time `ARG VITE_API_BASE_URL`.
   - Stage 2 serves static assets via `nginx:1.27-alpine` with gzip compression, 30-day `/assets/` caching, and SPA fallback (`try_files $uri $uri/ /index.html;`).
2. **Backend PHP + Apache (`Dockerfile.backend`):**
   - Installed `pdo`, `pdo_mysql`, `mysqli`, `gd` (JPEG/WEBP), `curl`, and enabled Apache `rewrite` and `headers`.
   - Enabled `AllowOverride All` in `/etc/apache2/apache2.conf`.
   - Configured production PHP logging (`display_errors = Off`, `log_errors = On`, `error_log = /proc/self/fd/2`, `upload_max_filesize = 10M`, `post_max_size = 20M`).
   - Created `/var/www/html/uploads/hostels` and `/var/www/html/uploads/profiles` owned by `www-data:www-data`.
3. **Database Security & Persistence (`docker-compose.yml`):**
   - MySQL `3306` is **not exposed publicly** to the host; it is only reachable on the internal `hostelsaathi_net` bridge network.
   - Persistent named volumes: `mysql_data` and `backend_uploads`.
   - Auto-initializes `hostelsaathi` schema and sample data from `./database/hostelsaathi.sql`.
   - Required passwords via `.env` (`${DB_PASS:?...}`, `${DB_ROOT_PASS:?...}`).

---

## 3. Docker Management Command Verification

| Command | Result | Notes |
|---|---|---|
| `docker compose config --quiet` | **PASS** | Exit code `0`. |
| `docker compose build --no-cache` | **PASS** | Built `hostelsathi-frontend` and `hostelsathi-backend`. |
| `docker compose up -d --wait` | **PASS** | All 3 services started and reached `(healthy)` state. |
| `docker compose ps` | **PASS** | Confirmed all 3 containers running and healthy. |
| `docker compose logs` | **PASS** | Verified MySQL init, Apache startup, and clean logs. |
| `docker compose restart` | **PASS** | All 3 containers restarted and returned to `(healthy)` with data intact (`11` hostels, `7` users). |
| `docker compose down` | **NOT TESTED** | Left containers running for user inspection. *(Preserves volumes.)* |
| `docker compose down --volumes` | **NOT RUN** | **WARNING:** `--volumes` permanently deletes `mysql_data` and `backend_uploads` — do not use casually! |

---

## 4. Database Backup & Restore Commands

```bash
# Backup MySQL database to a local .sql file
docker exec hostelsaathi-db mysqldump -u root -p"$DB_ROOT_PASS" hostelsaathi > backup_hostelsaathi.sql

# Restore from backup
Get-Content backup_hostelsaathi.sql | docker exec -i hostelsaathi-db mysql -u root -p"$DB_ROOT_PASS" hostelsaathi
```
