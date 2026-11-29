# HostelSaathi – Release Checklist
## Phase 9: Production Release

**Date:** 2026-11-28  
**Release Manager:** Phase 9 Audit  
**Target Environment:** Hostinger Shared PHP Hosting  
**Release Version:** 1.0.0-RC  

---

## Legend

| Symbol | Meaning |
|---|---|
| ✅ PASS | Verified and confirmed working |
| ❌ FAIL | Test failed or issue confirmed |
| ⬜ NOT TESTED | Cannot test without live environment / credentials |
| ⚠️ KNOWN ISSUE | Acknowledged, documented, non-blocking |
| 🔴 BLOCKER | Must resolve before go-live |

---

## PHASE 1: Pre-Deployment Checks

### 1.1 Code Quality

| Item | Status | Notes |
|---|---|---|
| PHP lint: all 64 backend files pass | ✅ PASS | PHP_LINT_OK confirmed |
| No PHP syntax errors | ✅ PASS | docker exec php -l checked |
| No hardcoded secrets in source code | ✅ PASS | Credentials in .env only |
| .env not committed to repo | ✅ PASS | .gitignore includes .env |
| All PDO queries use prepared statements | ✅ PASS | Reviewed in Phase 7 audit |
| No SELECT * in critical queries | ✅ PASS | Fixed in Phase 7 |

### 1.2 Database

| Item | Status | Notes |
|---|---|---|
| DB backup taken (pre-Phase 9) | ✅ PASS | pre_phase9_backup.sql (134,386 bytes) |
| All 22 tables present | ✅ PASS | Confirmed via mysql SHOW TABLES |
| 26 foreign keys intact | ✅ PASS | Verified via INFORMATION_SCHEMA |
| No negative available_beds | ✅ PASS | Query returned 0 rows |
| No orphan bookings | ✅ PASS | Query returned 0 rows |
| Paid payments without commission | ✅ PASS | Query returned 0 rows |
| 16 performance indexes applied | ✅ PASS | migration 004_performance_indexes.sql |
| Slow queries count | ✅ PASS | Slow_queries = 0 |
| Character set utf8mb4_unicode_ci | ✅ PASS | All tables verified |
| Production schema SQL prepared | ✅ PASS | hostelsaathi_production_schema.sql |
| Demo/test data excluded from production schema | ✅ PASS | Clean schema only |

### 1.3 Security Baseline

| Item | Status | Notes |
|---|---|---|
| SQL injection: no unparameterized queries | ✅ PASS | SEC-06 PASS (HTTP 200, no data leak) |
| CSRF protection on all POSTs | ✅ PASS | SEC-04 PASS (HTTP 403) |
| IDOR: student cannot approve booking | ✅ PASS | SEC-01 PASS (HTTP 403) |
| Unauthenticated admin access blocked | ✅ PASS | SEC-02 PASS (HTTP 401) |
| Student cannot access admin APIs | ✅ PASS | SEC-03 PASS (HTTP 403) |
| .env not publicly accessible | ✅ PASS | SEC-07 PASS (HTTP 403) |
| PHP execution blocked in /uploads | ✅ PASS | SEC-08 PASS (HTTP 403) |
| Webhook signature verified | ✅ PASS | SEC-05 PASS (HTTP 400 on bad sig) |
| Payment signature verified server-side | ✅ PASS | UAT-12 PASS (HTTP 400 on bad sig) |
| Passwords bcrypt-hashed | ✅ PASS | Verified via password_verify() |
| Rate limiting on login | ✅ PASS | 10 req/60s |
| Rate limiting on registration | ✅ PASS | 5 req/600s |
| Security headers (HSTS, CSP, XFO, XCTO) | ✅ PASS | Nginx nginx.conf configured |
| ServerTokens / X-Powered-By hidden | ✅ PASS | ServerTokens Prod + header_remove in backend |

### 1.4 Frontend Build

| Item | Status | Notes |
|---|---|---|
| React build: `npm run build` succeeds | ✅ PASS | 1675 modules, 0 errors |
| Lazy loading on all secondary pages | ✅ PASS | 23 pages behind React.lazy |
| SPA routing works after browser refresh | ✅ PASS | Nginx try_files + .htaccess fallback |
| API base URL correctly configured for production | ✅ PASS | VITE_API_BASE_URL="" for same-origin |
| Asset cache headers configured | ✅ PASS | 1 year for /assets/* |
| Gzip compression enabled | ✅ PASS | Nginx level 6 |
| Service worker sw.js no-cache | ✅ PASS | Nginx cache-control: no-cache for sw.js |

### 1.5 Payments

| Item | Status | Notes |
|---|---|---|
| Razorpay sandbox order creation | ✅ PASS | UAT-11 PASS (HTTP 201, sandbox=true) |
| Razorpay signature verification | ✅ PASS | UAT-12 PASS |
| Webhook signature verification | ✅ PASS | SEC-05 PASS |
| Webhook idempotency | ✅ PASS | payment_audit_logs table |
| No real money used in testing | ✅ PASS | Sandbox only |
| Live Razorpay keys configured for production | 🔴 BLOCKER | Must replace sandbox keys before go-live |

---

## PHASE 2: Deployment Steps

### 2.1 Database Migration

| Step | Status | Notes |
|---|---|---|
| Export local MySQL schema | ✅ PASS | hostelsaathi_production_schema.sql ready |
| Verify schema has no test/demo data | ✅ PASS | Confirmed |
| Create Hostinger MySQL database | ⬜ NOT TESTED | Pending Hostinger credentials |
| Import schema to Hostinger MySQL | ⬜ NOT TESTED | Pending |
| Verify all 22 tables in Hostinger DB | ⬜ NOT TESTED | Pending |
| Configure PDO credentials in .env | ⬜ NOT TESTED | Use .env.production.template |

### 2.2 Backend Deployment

| Step | Status | Notes |
|---|---|---|
| Upload PHP API files to public_html/api/ | ⬜ NOT TESTED | Pending |
| Upload config/env_loader.php | ⬜ NOT TESTED | Reads from ../hostelsaathi-config/.env |
| Place .env outside public_html | ⬜ NOT TESTED | Critical: must not be web-accessible |
| Upload .htaccess (security rules) | ⬜ NOT TESTED | Pending |
| Upload uploads/.htaccess (block PHP exec) | ⬜ NOT TESTED | Pending |
| Verify PHP 8.0+ on Hostinger | ⬜ NOT TESTED | Pending |
| Verify PDO_MySQL extension available | ⬜ NOT TESTED | Pending |

### 2.3 Frontend Deployment

| Step | Status | Notes |
|---|---|---|
| Run `npm run build` with production API URL | ✅ PASS | Build succeeds |
| Upload dist/ contents to public_html/ | ⬜ NOT TESTED | Pending |
| Verify index.html at public_html root | ⬜ NOT TESTED | Pending |
| Verify .htaccess SPA routing works | ⬜ NOT TESTED | Pending |
| Verify React routes after browser refresh | ⬜ NOT TESTED | Pending |

### 2.4 SSL / Domain

| Step | Status | Notes |
|---|---|---|
| Point domain to Hostinger nameservers | ⬜ NOT TESTED | Pending |
| Enable Let's Encrypt SSL on Hostinger panel | ⬜ NOT TESTED | Pending |
| HTTPS redirect in .htaccess | ✅ PASS | .htaccess rule ready |
| Verify HSTS header in production | ⬜ NOT TESTED | Pending |

---

## PHASE 3: Post-Deployment Verification

| Check | Status | Notes |
|---|---|---|
| Home page loads at HTTPS domain | ⬜ NOT TESTED | Pending |
| Student registration works | ⬜ NOT TESTED | UAT-01 PASS locally |
| Student login works | ⬜ NOT TESTED | UAT-02 PASS locally |
| Hostel search returns results | ⬜ NOT TESTED | UAT-03 PASS locally |
| Booking creation works | ⬜ NOT TESTED | UAT-06 PASS locally |
| Owner login and booking approval | ⬜ NOT TESTED | UAT-08/09 PASS locally |
| Admin login and dashboard | ⬜ NOT TESTED | UAT-13 PASS locally |
| Razorpay LIVE mode checkout | 🔴 BLOCKER | Requires live Razorpay keys + KYC |
| Email notifications (SMTP) | ⬜ NOT TESTED | Requires SMTP credentials |
| SSL certificate valid | ⬜ NOT TESTED | Pending |
| .env file not accessible via browser | ⬜ NOT TESTED | SEC-07 PASS locally |
| Error logging enabled (not to screen) | ✅ PASS | PHP error_log to file; display_errors=Off |
| UptimeRobot / monitoring set up | ⬜ NOT TESTED | Recommended post-deploy |
| Database backup scheduled | ⬜ NOT TESTED | Use Hostinger automated backup |

---

## Critical Blockers Summary

| # | Blocker | Action Required |
|---|---|---|
| 1 | 🔴 Hostinger production deployment not tested | Deploy and verify with live Hostinger credentials |
| 2 | 🔴 Razorpay live keys not configured | Replace sandbox keys; complete Razorpay KYC |
| 3 | 🔴 SMTP credentials not configured | Configure email host, user, password in .env |
| 4 | 🔴 Seed passwords not updated | Change Password@123 for all production users before go-live |

---

*Checklist generated: 2026-11-28 | HostelSaathi Phase 9 Release*
