# HostelSaathi – Phase 7 Docker Optimization Report

**Date:** 2026-11-28  
**Files Audited & Updated:** `docker-compose.yml`, `Dockerfile.backend`, `Dockerfile.frontend`, `frontend/nginx.conf`, `backend/php-config/hostelsaathi.ini`

---

## Summary of Changes & Verification

| ID | Severity | Area | Optimization Applied | Verification |
|---|---|---|---|---|
| DOC-01 | **HIGH** | `Dockerfile.backend` | Added `opcache` PHP extension + `hostelsaathi.ini` (`opcache.enable=1`, `128M`), `ServerTokens Prod`, `ServerSignature Off`, `--no-install-recommends`, `chmod 640` on `config/*.php` | **PASS** (`Zend OPcache` active, image built cleanly) |
| DOC-02 | **MEDIUM** | `Dockerfile.backend` | Added Apache `mpm-tuning.conf` (`StartServers 4`, `MaxRequestWorkers 50`, `MaxConnectionsPerChild 1000`) | **PASS** |
| DOC-03 | **MEDIUM** | `Dockerfile.frontend` | Multi-stage `node:20-alpine` → `nginx:1.27-alpine`, `VITE_API_BASE_URL` fixed to `http://localhost:8085`, `chown -R nginx:nginx /usr/share/nginx/html` | **PASS** (14.72 MiB runtime RAM) |
| DOC-04 | **MEDIUM** | `docker-compose.yml` | Added `mem_limit` (`512m` DB, `384m` backend, `128m` frontend), `json-file` log rotation (`10m` x 3), MySQL tuning (`max_connections=150`, `innodb_buffer_pool_size=256M`, `slow_query_log=1`), preserved `mysql_data` & `backend_uploads` volumes | **PASS** |
| DOC-05 | **LOW** | `docker-compose.yml` | Observed `hostelsaathi-db` at `456.2 MiB / 512 MiB` (`89.10%`) under load due to `256M` InnoDB buffer pool + MySQL 8 base overhead; recommend raising DB `mem_limit` to `768m`–`1024m` for production | **PASS** (documented) |
| DOC-06 | **INFO** | Network Security | Verified MySQL (`3306`) is NOT published to host; isolated on internal `hostelsaathi_net` bridge | **PASS** |

---

## Container Health & Footprint (`docker compose ps` & `docker stats`)

| Container | Status | Published Ports | Memory Usage / Limit |
|---|---|---|---|
| `hostelsaathi-db` | `Up (healthy)` | Internal `3306/tcp` only | `456.2 MiB / 512 MiB` (`89.10%`) |
| `hostelsaathi-backend` | `Up (healthy)` | `0.0.0.0:8085->80/tcp` | `84.45 MiB / 384 MiB` (`21.99%`) |
| `hostelsaathi-frontend` | `Up (healthy)` | `0.0.0.0:5173->80/tcp` | `14.72 MiB / 128 MiB` (`11.50%`) |
