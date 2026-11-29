# HostelSaathi – Phase 7 Performance Optimization Report

**Date:** 2026-11-28  
**Stack:** React 18 + Vite 7.3.8 + Tailwind CSS | PHP 8.2 + Apache 2.4 (`mpm_prefork`) | MySQL 8.0.46

---

## Summary of Optimizations

| ID | Layer | Severity | Finding / Optimization | Fix Applied | Verification |
|---|---|---|---|---|---|
| PERF-01 | Backend / PHP | **HIGH** | PHP OPcache was not installed/configured | Installed `opcache` in `Dockerfile.backend`; added `backend/php-config/hostelsaathi.ini` (128MB, `realpath_cache_size=4096K`) | **PASS** (`Zend OPcache` active in `php -m`) |
| PERF-02 | Backend / Apache | **MEDIUM** | Default `mpm_prefork` worker config untuned | Configured `mpm-tuning.conf` (`StartServers 4`, `MaxRequestWorkers 50`, `MaxConnectionsPerChild 1000`) | **PASS** |
| PERF-03 | Backend / HTTP | **MEDIUM** | Public hostel listing & search lacked HTTP cache headers | Added `Cache-Control: public, max-age=30, stale-while-revalidate=60` to `hostels/list.php` and `search/hostels.php` | **PASS** |
| PERF-04 | Frontend / Bundle | **HIGH** | All 28 pages imported eagerly in `App.jsx` | Converted 23 secondary/role pages to `React.lazy()` + `Suspense`; configured `manualChunks` in `vite.config.js` | **PASS** (28 split chunks, `index` 22.02 kB gzip) |
| PERF-05 | Frontend / Nginx | **MEDIUM** | Basic gzip without `gzip_vary`, `gzip_comp_level 6`, or 1-year asset caching | Updated `frontend/nginx.conf` with level-6 gzip, `expires 1y` on `/assets/`, `no-store` on `/sw.js` | **PASS** |
| PERF-06 | Backend / Concurrency | **HIGH** | Single-container Apache `mpm_prefork` saturates above ~100 concurrent connections | Measured empirically in Load Test (0% errors at 100 VUs, 29.5%–89.2% socket timeouts at 500–5,000 VUs) | **FAIL** for 5,000 VUs on single-node Docker |

---

## Frontend Production Build Breakdown (`npm run build`)

- **Modules transformed:** `1675`
- **Build time:** `4.97s`
- **Core shared chunks:**
  - `vendor-react`: `162.32 kB` (`53.27 kB` gzip)
  - `index` (core shell + eager public pages): `80.68 kB` (`22.02 kB` gzip)
  - `vendor-http` (`axios`): `59.15 kB` (`22.24 kB` gzip)
  - `vendor-ui` (`lucide-react`): `15.36 kB` (`5.34 kB` gzip)
  - `index.css`: `35.21 kB` (`6.77 kB` gzip)
- **Lazy-loaded route chunks:** 23 individual page chunks ranging from `1.09 kB` (`0.57 kB` gzip) to `16.52 kB` (`4.44 kB` gzip).

---

## Stress & Recovery Test Results

| Test | Description | Result |
|---|---|---|
| Session / Auth Guard | Unauthenticated `GET /api/bookings/list.php` and `/api/admin/dashboard.php` | **PASS** — both returned HTTP `401` |
| Webhook Signature Guard | `POST /api/payments/webhook.php` with invalid HMAC | **PASS** — returned HTTP `400` |
| Duplicate Webhook Event | Two identical `payment.captured` webhooks with valid HMAC | **PASS** — 1st processed (`200`), 2nd rejected as idempotent duplicate (`200 duplicate:true`) |
| Container Restart Recovery | `docker compose restart database backend frontend` | **PASS** — all 3 containers healthy in ~10s; `GET /api/hostels/list.php` returned HTTP `200`; all DB data intact |
| Concurrent Final-Bed Booking | 5 simultaneous `POST /api/bookings/create.php` for a room with `available_beds=1` | **PASS (with note)** — 5 `pending` requests created (by design; bed deduction and `FOR UPDATE` capacity check execute on owner approval in `update-status.php`) |
| Network Interruption / DB Exhaustion | External chaos network fault injection | **NOT TESTED** (covered indirectly via 5,000-VU saturation test; `max_used_connections` peaked at 46/150) |
