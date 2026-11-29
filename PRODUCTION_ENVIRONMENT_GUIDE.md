# HostelSaathi – Production Environment Configuration Guide

All secrets must live in `../hostelsaathi-config/.env` (one level above `public_html/`), **never** inside `public_html/` or committed to Git.

## Required Variables

| Variable | Example / Production Value | Purpose |
|---|---|---|
| `HS_DB_HOST` | `127.0.0.1` | Hostinger local MySQL host |
| `HS_DB_NAME` | `uXXXXXXXXX_hostelsathi` | Hostinger MySQL database name |
| `HS_DB_USER` | `uXXXXXXXXX_hostelsathi` | Hostinger MySQL username |
| `HS_DB_PASS` | *(strong random password)* | Hostinger MySQL password |
| `CORS_ALLOWED_ORIGIN` | `https://YOUR_DOMAIN.com,https://www.YOUR_DOMAIN.com` | Allowed HTTPS frontend origins |
| `RAZORPAY_KEY_ID` | `rzp_test_...` *(switch to `rzp_live_...` only when authorized)* | Razorpay Key ID |
| `RAZORPAY_KEY_SECRET` | *(from Razorpay Dashboard)* | Razorpay Key Secret |
| `RAZORPAY_WEBHOOK_SECRET` | *(from Razorpay Webhooks)* | Webhook HMAC verification secret |
| `SMTP_HOST` | `smtp.hostinger.com` | Outbound SMTP host |
| `SMTP_PORT` | `587` | TLS port |
| `SMTP_USER` | `no-reply@YOUR_DOMAIN.com` | Hostinger email account |
| `SMTP_PASS` | *(email password)* | SMTP password |
| `SMTP_ENCRYPTION` | `tls` | `tls` (587) or `ssl` (465) |
| `SMTP_FROM_EMAIL` | `no-reply@YOUR_DOMAIN.com` | Sender email |
| `SMTP_FROM_NAME` | `HostelSaathi` | Sender display name |
| `VAPID_PUBLIC_KEY` | *(optional)* | Web Push public key |
| `VAPID_PRIVATE_KEY` | *(optional)* | Web Push private key |
| `VAPID_SUBJECT` | `mailto:support@YOUR_DOMAIN.com` | VAPID contact URI |
| `WHATSAPP_ENABLED` | `false` | Set `true` only with Meta Cloud API keys |
