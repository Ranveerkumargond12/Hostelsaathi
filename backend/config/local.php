<?php
/**
 * HostelSaathi – Shared Hosting Quick Config
 *
 * For Hostinger / cPanel shared hosting:
 *   1. Set DB_PASS to your actual MySQL password via your hosting control panel.
 *   2. Upload backend/ to your public_html/api/ folder (or a subdomain).
 *   3. Update CORS_ALLOWED_ORIGIN to your frontend URL.
 *
 * For Docker / local XAMPP:
 *   Set environment variables HS_DB_* instead.
 */

// Paste your Hostinger MySQL password here (overridden by HS_DB_PASS env var if set)
define('HS_LOCAL_DB_PASS', '');   // <-- fill in your DB password

// Define values used by database.php using this file as the source
if (!defined('HS_DB_PASS_LOADED')) {
    define('HS_DB_PASS_LOADED', true);

    if (getenv('HS_DB_PASS') === false && HS_LOCAL_DB_PASS !== '') {
        putenv('HS_DB_PASS=' . HS_LOCAL_DB_PASS);
    }
}
