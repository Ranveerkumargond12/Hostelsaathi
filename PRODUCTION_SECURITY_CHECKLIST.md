# HostelSaathi – Production Security Checklist (Subdomain)
**Target URL:** `https://hostelsaathi.binakamke.com/`

| # | Security Control | Implementation | Local Status | Live Subdomain Status |
|---|---|---|---|---|
| 1 | `.env` inaccessible publicly | Placed outside `<subdomain_root>` + `.htaccess` `<FilesMatch>` deny | ✅ PASS (SEC-07) | ⬜ NOT TESTED |
| 2 | `config/`, `middleware/`, `services/`, `templates/`, `utils/` blocked | `.htaccess` `RewriteRule ^(config\|middleware\|services\|templates\|utils)(/\|$) - [F,L]` | ✅ PASS | ⬜ NOT TESTED |
| 3 | SQL injection protection | PDO prepared statements (`ATTR_EMULATE_PREPARES => false`) | ✅ PASS (SEC-06) | ⬜ NOT TESTED |
| 4 | XSS protection | React JSX escaping + `sanitizeText()` + `X-Content-Type-Options: nosniff` | ✅ PASS | ⬜ NOT TESTED |
| 5 | CSRF protection | `X-CSRF-Token` validated against `$_SESSION['csrf_token']` on POST/PUT/DELETE | ✅ PASS (SEC-04) | ⬜ NOT TESTED |
| 6 | Role-based authorization & IDOR | `requireAuth()`, `owner.php`, `admin.php` + ownership checks | ✅ PASS (SEC-01/02/03) | ⬜ NOT TESTED |
| 7 | Secure session cookies | `httponly => true`, `samesite => 'Lax'`, `secure => true` on HTTPS / `X-Forwarded-Proto: https` | ✅ CONFIGURED | ⬜ NOT TESTED |
| 8 | Strict CORS policy | `https://hostelsaathi.binakamke.com` whitelisted; localhost fallback restricted to local hosts | ✅ CONFIGURED | ⬜ NOT TESTED |
| 9 | Upload PHP execution blocked | `uploads/.htaccess` disables PHP engine & denies script extensions | ✅ PASS (SEC-08) | ⬜ NOT TESTED |
| 10 | Backup/log/hidden files blocked | `.htaccess` denies `\.(env\|sql\|log\|ini\|bak\|sh\|md)$` and `^\.` | ✅ CONFIGURED | ⬜ NOT TESTED |
| 11 | Directory listing disabled | `Options -Indexes -MultiViews` | ✅ CONFIGURED | ⬜ NOT TESTED |
| 12 | HTTPS enforced | `.htaccess` 301 redirect to `https://` + HSTS header | ✅ CONFIGURED | ⬜ NOT TESTED |
| 13 | Production error handling | `php_flag display_errors Off`, `log_errors On` | ✅ CONFIGURED | ⬜ NOT TESTED |
| 14 | Razorpay test mode only | `rzp_test_...` keys + HMAC-SHA256 signature & webhook verification | ✅ PASS (UAT-12/SEC-05) | ⬜ NOT TESTED |
