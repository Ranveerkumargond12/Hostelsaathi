# HostelSaathi – Known Issues
## Phase 9: Production Readiness Audit

**Date:** 2026-11-28  
**Version:** 1.0.0-RC  

---

## Severity Classification

| Level | Meaning |
|---|---|
| 🔴 CRITICAL | Blocks production launch or exposes security risk |
| 🟠 HIGH | Significant functional or performance issue |
| 🟡 MEDIUM | Noticeable limitation; workaround available |
| 🟢 LOW | Minor; cosmetic or edge case |
| ℹ️ INFO | Design decision; documented intentionally |

---

## Issue List

---

### ISSUE-001 — Hostinger Production Deployment Not Tested

**Severity:** 🔴 CRITICAL (Blocker)  
**Category:** Deployment  
**Found in Phase:** 8  

**Description:**  
The complete Hostinger deployment package has been prepared (`hostinger-deploy/`) but has never been deployed to a live Hostinger shared hosting account. No live domain, no live database, no live SSL has been verified.

**Impact:**  
The application cannot be declared production-ready until this is verified in the live environment.

**Resolution:**  
Deploy using the step-by-step `HOSTINGER_DEPLOYMENT_GUIDE.md`. Provide Hostinger account credentials, database credentials, and domain details to complete deployment.

**Workaround:**  
None. This is a mandatory step before go-live.

---

### ISSUE-002 — Razorpay Live Keys Not Configured

**Severity:** 🔴 CRITICAL (Blocker for payments)  
**Category:** Payments  
**Found in Phase:** 5  

**Description:**  
All payment tests use Razorpay sandbox mode (`rzp_test_sandbox_` prefix orders). The `.env.production.template` has placeholder values for `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.

**Impact:**  
Payments will not work in production until live Razorpay keys are configured and Razorpay KYC/activation is completed.

**Resolution:**  
1. Complete Razorpay merchant KYC.
2. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in production `.env`.
3. Update frontend `VITE_RAZORPAY_KEY_ID` to live key.
4. Test a ₹1 transaction in live mode before full launch.

---

### ISSUE-003 — Default Seed Passwords Identical for All Users

**Severity:** 🔴 CRITICAL (Security — Before Go-Live)  
**Category:** Security  
**Found in Phase:** 9  

**Description:**  
All seeded users (admin, owners) share the same bcrypt hash corresponding to `Password@123`. This was discovered during the Phase 9 audit.

**Impact:**  
If demo/seed data is imported into production, all accounts would share a known password, posing a critical security risk.

**Resolution:**  
Before production launch:
1. Change admin password via `/admin/profile` or direct DB `UPDATE users SET password = ... WHERE role='admin'`.
2. Force all owner accounts to reset passwords on first login.
3. Remove or exclude all seed/demo user accounts from production DB import.
4. Use `hostelsaathi_production_schema.sql` (no demo data) for production import.

---

### ISSUE-004 — Apache mpm_prefork: 50-Worker Ceiling

**Severity:** 🟠 HIGH  
**Category:** Performance / Scalability  
**Found in Phase:** 7  

**Description:**  
The backend Docker container uses Apache `mpm_prefork` with `MaxRequestWorkers 50`. Load testing showed:
- 100 VUs: 0% error rate ✅
- 500+ VUs: socket timeouts / connection refused ❌

**Impact:**  
The application cannot serve more than ~50 simultaneous requests. Any traffic spike above this threshold will result in connection failures for new users.

**Resolution Options:**
- **Short-term:** This is acceptable for Hostinger shared hosting (which enforces its own concurrency limits anyway).
- **Long-term:** Switch to `mpm_event` + `php-fpm` for 10x worker capacity. Add a CDN (Cloudflare) in front to cache static assets and reduce origin load.
- **Scale-out:** Move to a VPS or container orchestration (Kubernetes) for horizontal scaling.

**Workaround:**  
Hostinger shared hosting has server-side concurrency management. The 50-worker limit is a Docker-local concern only. Monitor with UptimeRobot and scale if needed.

---

### ISSUE-005 — MySQL Container Memory at 79% at Idle

**Severity:** 🟡 MEDIUM  
**Category:** Infrastructure  
**Found in Phase:** 7  

**Description:**  
The `hostelsaathi-db` container uses 406MiB out of 512MiB limit at idle (79%).

**Impact:**  
Under load, the MySQL container may hit its memory limit, causing InnoDB buffer pool eviction and slow queries, or in extreme cases, OOM kills.

**Resolution:**  
Increase MySQL container `mem_limit` from `512m` to `768m` in `docker-compose.yml`:
```yaml
deploy:
  resources:
    limits:
      memory: 768m
```

**Workaround:**  
On Hostinger, MySQL is managed by the host — this Docker-specific limit does not apply. For local dev, increase as above.

---

### ISSUE-006 — Rate Limiter Uses Session-Based Fallback (Not Per-IP)

**Severity:** 🟡 MEDIUM  
**Category:** Security  
**Found in Phase:** 7  

**Description:**  
`rate_limit.php` was designed to use APCu for IP-based rate limiting. However, APCu is not installed in the Docker PHP image, so the fallback is session-based rate limiting.

**Impact:**  
- Rate limits are enforced per PHP session, not per IP address.
- An attacker starting a new session (no cookie) could bypass the per-session limit.
- Effective against casual abuse; not effective against determined attackers using new sessions per request.

**Resolution:**  
Install APCu in the Docker PHP image:
```dockerfile
RUN docker-php-ext-install opcache && pecl install apcu && docker-php-ext-enable apcu
```
Or use Redis for distributed rate limiting across multiple nodes.

**Workaround:**  
Hostinger/Apache-level rate limiting via `.htaccess` `mod_reqtimeout` or Cloudflare rate limiting rules.

---

### ISSUE-007 — Duplicate X-Frame-Options Header on Backend

**Severity:** 🟢 LOW  
**Category:** Security Headers  
**Found in Phase:** 7  

**Description:**  
The backend sends `X-Frame-Options: SAMEORIGIN` from two sources:
1. `backend/.htaccess` (Apache header directive)
2. `cors.php` (PHP `header()` call)

**Impact:**  
Browsers receive a duplicate response header. Most browsers handle this gracefully (use the first value). No functional security impact.

**Resolution:**  
Remove the duplicate from either `.htaccess` or `cors.php`.

**Workaround:**  
None required — browsers handle duplicate X-Frame-Options without issue.

---

### ISSUE-008 — Multiple Pending Bookings Allowed for Same Room

**Severity:** ℹ️ INFO (Design Decision)  
**Category:** Business Logic  
**Found in Phase:** 9  

**Description:**  
`create.php` allows a student to create a pending booking for a room even if other pending bookings exist for that room. Bed deduction only happens on owner approval (`FOR UPDATE` row lock).

**Impact:**  
Multiple students may be in a "pending" state for the same bed simultaneously. Only the first booking to be approved will decrement `available_beds`. Subsequent approvals for the same room check `available_beds > 0` before approving.

**Design Rationale:**  
This is intentional — it mirrors the "express interest" model common in hostel booking platforms. Owner decides who gets the room.

**Resolution:**  
No change required. Document as intended behavior.

---

### ISSUE-009 — Email Notifications Not Configured in Docker

**Severity:** 🟡 MEDIUM  
**Category:** Notifications  
**Found in Phase:** 6  

**Description:**  
The email notification service (`EmailNotificationService.php`) uses PHP SMTP with configurable credentials. In the Docker development environment, no SMTP credentials are configured, so email notifications are silently dropped.

**Impact:**  
Students and owners will not receive email alerts in the local dev environment.

**Resolution:**  
In production `.env`, configure:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@yourdomain.com
SMTP_PASS=your_app_password
SMTP_FROM_NAME=HostelSaathi
```

**Workaround:**  
Use Hostinger's built-in email hosting or Mailgun/SendGrid for production.

---

### ISSUE-010 — WhatsApp Notifications Are Optional / Not Configured

**Severity:** 🟢 LOW  
**Category:** Notifications  
**Found in Phase:** 6  

**Description:**  
WhatsApp notification support exists in the codebase but requires a third-party API provider (Twilio/360dialog/Meta Business API). No credentials are configured.

**Impact:**  
WhatsApp notifications will not send until a provider is configured.

**Resolution:**  
Configure WhatsApp provider credentials in `.env` when ready. The integration point is `WhatsAppNotificationService.php`.

**Workaround:**  
Feature is optional. Email + in-app notifications cover the core requirement.

---

### ISSUE-011 — Browser Push Notifications Require HTTPS

**Severity:** ℹ️ INFO  
**Category:** Notifications  
**Found in Phase:** 6  

**Description:**  
Web Push API (VAPID) requires HTTPS. Push notifications are disabled in the local Docker HTTP development environment.

**Impact:**  
Push notifications will only work after SSL is enabled on production domain.

**Resolution:**  
Enable SSL on Hostinger (Let's Encrypt — free). VAPID keys and Service Worker are already configured.

---

### ISSUE-012 — Owner Earnings API Returns `total=undefined`

**Severity:** 🟢 LOW  
**Category:** API Response  
**Found in Phase:** 9  

**Description:**  
The `/api/owner/earnings.php` API returns HTTP 200 but the `total_earning` field is undefined in the JSON response (UAT-14b evidence: `total=undefined`). The API likely uses a different field name.

**Impact:**  
The earnings value is returned but under a different key than expected by the test harness. Frontend may display the correct value if it references the correct key.

**Resolution:**  
Inspect `earnings.php` response structure and align the frontend display component with the actual field name.

---

## Summary Table

| ID | Issue | Severity | Status |
|---|---|---|---|
| ISSUE-001 | Hostinger deployment not tested | 🔴 CRITICAL | Open — Blocker |
| ISSUE-002 | Razorpay live keys not configured | 🔴 CRITICAL | Open — Blocker |
| ISSUE-003 | Default seed passwords identical | 🔴 CRITICAL | Open — Blocker |
| ISSUE-004 | Apache mpm_prefork 50-worker ceiling | 🟠 HIGH | Known — Acceptable for Hostinger |
| ISSUE-005 | MySQL container memory at 79% | 🟡 MEDIUM | Known — Increase mem_limit |
| ISSUE-006 | Rate limiter session-based fallback | 🟡 MEDIUM | Known — Install APCu or Redis |
| ISSUE-007 | Duplicate X-Frame-Options header | 🟢 LOW | Known — Cosmetic |
| ISSUE-008 | Multiple pending bookings (same room) | ℹ️ INFO | Design decision — Intentional |
| ISSUE-009 | Email SMTP not configured in Docker | 🟡 MEDIUM | Known — Configure in production |
| ISSUE-010 | WhatsApp notifications not configured | 🟢 LOW | Known — Optional feature |
| ISSUE-011 | Push notifications require HTTPS | ℹ️ INFO | Expected — Works after SSL |
| ISSUE-012 | Owner earnings API field name mismatch | 🟢 LOW | Open — Minor fix needed |

---

*Document generated: 2026-11-28 | HostelSaathi Phase 9 Known Issues*
