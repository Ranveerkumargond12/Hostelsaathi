# HostelSaathi – Phase 7 Load Test Report

**Date:** 2026-11-28  
**Environment:** Local Docker Desktop (Windows), 3 containers (`hostelsaathi-frontend` 128MB, `hostelsaathi-backend` 384MB, `hostelsaathi-db` 512MB)  
**Tool:** Custom Node.js v24.15.0 HTTP Keep-Alive Load Runner (`load_test.mjs`) *(k6 / JMeter not installed on host)*  
**Workload Mix:** Frontend `/` (`5173`), `/api/hostels/list.php`, `/api/search/hostels.php?city=Lucknow`, `/api/hostels/details.php?id=1`, `/api/rooms/list.php?hostel_id=1`, `/api/auth/profile.php`  
**Payment Safety:** Zero Razorpay calls; zero real room availability modified.

---

## Load Test Results (Observed)

| Scenario | Concurrency (VUs) | Total Requests | Duration (s) | RPS | Avg (ms) | P50 (ms) | P90 (ms) | P95 (ms) | P99 (ms) | HTTP 2xx | HTTP 4xx | HTTP 5xx | Net/Timeout Errors | Error Rate | Target Assessment |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **A** | 100 | 300 | 10.24 | 29.29 | 1850.30 | 11.27 | 7955.73 | 9975.39 | 10078.17 | 300 | 0 | 0 | 0 | **0.00%** | **PASS** (0% error) / **FAIL** (P95 > 500ms) |
| **B** | 500 | 1,000 | 30.61 | 32.67 | 6261.59 | 5006.88 | 15411.35 | 15443.38 | 15468.19 | 705 | 0 | 0 | 295 | **29.50%** | **FAIL** |
| **C** | 1,000 | 2,000 | 31.42 | 63.65 | 9305.39 | 15198.43 | 15908.04 | 16010.44 | 16091.59 | 928 | 0 | 0 | 1,072 | **53.60%** | **FAIL** |
| **D** | 2,500 | 2,500 | 16.56 | 150.95 | 10461.70 | 16281.41 | 16361.42 | 16361.89 | 16363.14 | 528 | 0 | 0 | 1,972 | **78.88%** | **FAIL** |
| **E** | 5,000 | 5,000 | 17.81 | 280.81 | 6977.14 | 2421.48 | 17577.69 | 17590.15 | 17595.47 | 540 | 0 | 0 | 4,460 | **89.20%** | **FAIL** |

---

## Resource Telemetry During/After Load Test

- **HTTP 5xx count across all 10,800 requests:** `0` (the PHP application never crashed or threw 500s).
- **MySQL `Max_used_connections`:** `46` (within `max_connections = 150`).
- **MySQL `Slow_queries`:** `0`.
- **Container Memory Peak Observed:**
  - `hostelsaathi-frontend`: `14.72 MiB / 128 MiB` (`11.50%`)
  - `hostelsaathi-backend`: `84.45 MiB / 384 MiB` (`21.99%`)
  - `hostelsaathi-db`: `456.2 MiB / 512 MiB` (`89.10%`)

---

## Honest 5,000-User Scalability Assessment

**Verdict: NOT READY for 5,000 concurrent users on the current single-container Docker Compose deployment.**

### Identified Bottlenecks
1. **Apache `mpm_prefork` Worker Cap (`MaxRequestWorkers = 50`):** Every concurrent PHP request holds a full Apache worker process. Beyond 50 simultaneous backend requests, connections queue in TCP backlog and hit the 15s client socket timeout.
2. **Docker Desktop Windows Port-Forwarding Overhead:** Local WSL2/Docker Desktop NAT adds connection-establishment latency under >500 simultaneous sockets.
3. **No Shared In-Memory Response/Session Cache (Redis):** Every request hits local PHP file sessions and MySQL directly.

### Architecture Required for 5,000 Concurrent Users
1. Replace `php:8.2-apache` (`mpm_prefork`) with **Nginx + PHP-FPM** behind a load balancer with multiple backend replicas.
2. Move PHP sessions & public read caching (`hostels/list.php`, `search/hostels.php`) to **Redis**.
3. Serve static frontend assets and uploaded images behind a **CDN** (Cloudflare / CloudFront).
4. Increase MySQL container memory limit to `1 GB+` and add a **MySQL Read Replica** for search/listing traffic.
