# HostelSaathi Authentication Audit

**Scope:** the active React/Vite frontend and Core PHP/PDO API in this workspace, local schema dump, Docker configuration, and deployment layouts. The live Hostinger MySQL database, production browser, and production server logs were not accessible from this workspace. No production credentials or records were read or changed.

## Findings and root causes

| Finding | Root cause and impact | Affected files | Required action |
| --- | --- | --- | --- |
| Password login was hidden behind a demo OTP screen | `LoginPage` selected the voice/mobile path on every fresh visit. It made the requested email/password flow secondary and led users into an OTP path that did not send SMS. | `frontend/src/pages/LoginPage.jsx`, `frontend/src/pages/OtpVerificationPage.jsx`, `backend/api/auth/otp-verify.php`, `backend/config/otp.php` | Make email/password the default and disable fake OTP authentication outside explicit local development. |
| Production API requests could target localhost | Both the API client default and tracked `frontend/.env.production` pointed at `http://localhost:8085`; a deployed browser interprets that as the visitor's own computer. | `frontend/src/services/api.js`, `frontend/.env.production` | Default production builds to same-origin `/api`; keep the Docker development override available. |
| Local dev API could fail when Vite selected port 5175 | `frontend/.env` sent browser requests directly to port 8085 while the backend CORS allowlist included ports 5173/5174 but not 5175. The running API returned no `Access-Control-Allow-Origin` for `http://localhost:5175`. | `frontend/.env`, `frontend/vite.config.js`, `backend/config/cors.php` | Use the existing Vite `/api` proxy for dev and allow the explicit 5175 origin for direct local API use. |
| Login, registration, and logout did not check CSRF | The shared token validator existed and state-changing APIs generally used it, but these three entry points omitted it. | `backend/api/auth/login.php`, `register.php`, `logout.php`, `frontend/src/services/api.js` | Bootstrap the CSRF token and validate it at each endpoint. |
| Rate limiting did not protect independent anonymous clients | Without APCu, the fallback was attached to a PHP session and skipped if the session was unavailable. Separate sessions could bypass the limit. | `backend/middleware/rate_limit.php` | Use a lock-protected host temporary file shared between workers; return a safe 503 if storage fails. |
| Session bootstrap could keep legacy sessions without timestamps | Expiration only rejected nonzero timestamps that were old. A session with missing timestamps did not satisfy either expiration check. | `backend/config/cors.php` | Expire authenticated sessions with missing timestamps. |
| A profile request could race with a successful login | The initial profile check could finish after login and overwrite the newly authenticated React state. | `frontend/src/context/AuthContext.jsx` | Ignore stale profile responses after auth changes. |
| OTP page lost its mobile number on refresh | React Router `location.state` is transient and disappears on browser refresh, so the page redirected away without a phone number. | `frontend/src/pages/LoginPage.jsx`, `frontend/src/pages/OtpVerificationPage.jsx` | Preserve the pending phone in tab-scoped session storage until verification succeeds. |
| Every client-side route could render blank after visiting OTP | `VoiceNavigator` returned before its remaining hooks on `/verify-otp`, changing the hook count when the path changed. React raised a hooks-order error; the navigator was also outside the route error boundary. A full reload reset the component and could make the route appear again. | `frontend/src/components/VoiceNavigator.jsx`, `frontend/src/App.jsx` | Keep hook calls unconditional and put the navigator inside the error boundary. |
| Demo OTP was enabled by default and accepted arbitrary four-digit values | When no setting was found, `isDemoOtpMode()` returned true; OTP verification then logged in an existing number or created a student account. No SMS provider verified the code. | `backend/config/otp.php`, `backend/api/auth/otp-verify.php`, `frontend/src/pages/OtpVerificationPage.jsx` | Require explicit local-only opt-in; show a provider-not-configured message elsewhere. |

## Existing controls observed

- Password login uses PDO prepared statements and `password_verify()`, then removes the selected password hash before returning user data.
- The local SQL schema defines `student`, `professional`, `owner`, and `admin`, stores password hashes in a 255-character column, and has unique email and phone indexes. No account-status column appears in that local schema.
- Registration hashes passwords, checks for duplicate email/phone, and does not permit public admin registration. New registrations are now limited to `student` and `owner`; existing `professional` records remain supported for login and authorization.
- PHP middleware re-reads the role from the database for authenticated requests. Admin APIs use `requireAdmin()`; owner APIs use `requireOwnerOrAdmin()`. The API scan found no additional unguarded private data endpoints beyond the intentionally public OTP verification flow (which is now local-demo-only) and public read endpoints.
- Sessions use HttpOnly cookies, `SameSite=Lax`, Secure on HTTPS, session ID regeneration after authentication, idle/absolute expiration, and server-side logout destruction.
- CORS uses an explicit origin allowlist and credentials; no wildcard origin is configured.
- Existing state-changing APIs commonly call `verifyCsrfToken()` and use prepared statements.

## Database and recovery risks

- The production database is configured by environment, but connectivity and actual schema were not available for inspection. The schema conclusions above apply only to `database/hostelsaathi.sql`; Hostinger role ENUM values and any account-status column remain **unverified**.
- No schema changes or migrations are required by this repair. No users, tables, passwords, or AUTO_INCREMENT values were modified.
- Forgot-password/reset-password endpoints are not present in the inspected backend API. SMTP configuration exists for notifications, but no password reset flow was found; none was invented.
- The source SQL dump includes seeded sample accounts. Do not import it into the production database as part of this repair.

## Security risks remaining for production review

- Until deployment sets `HS_APP_ENV=production` (or leaves it unset) and `DEMO_OTP_MODE=false`, the local-demo OTP configuration must be reviewed. Production default is now fail-closed.
- Hostinger should configure database and SMTP credentials outside the public document root. This audit did not inspect secret values.
- The local schema's lack of an account-status column means status-based account suspension cannot be confirmed. Do not add a status query until the live schema is inspected.
- The administrator is now intentionally pinned in code to `users.id = 1` and also must retain database role `admin`. The project seed uses ID 1 for its admin, but the live Hostinger row was not inspected. If production's intended admin has another ID, its admin APIs will deny that account until the fixed ID is deliberately changed in the backend and frontend constants.
- File-backed rate limiting is shared among PHP workers on one host. It is not a distributed limiter across multiple separate hosts.
