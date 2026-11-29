# HostelSaathi – Local Pre-Upload Package Validator
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "=== Validating HOSTINGER_SUBDOMAIN_DEPLOYMENT ===" -ForegroundColor Cyan

$required = @(
  "$root\frontend_dist\index.html",
  "$root\frontend_dist\.htaccess",
  "$root\frontend_dist\sw.js",
  "$root\backend\api\auth\login.php",
  "$root\backend\api\hostels\list.php",
  "$root\backend\config\database.php",
  "$root\backend\config\cors.php",
  "$root\backend\config\env_loader.php",
  "$root\backend\uploads\.htaccess",
  "$root\database\PRODUCTION_DATABASE_MIGRATION.sql",
  "$root\configuration\.env.subdomain.template"
)

foreach ($f in $required) {
  if (!(Test-Path $f)) { throw "Missing required file: $f" }
}
Write-Host "[OK] All required files present." -ForegroundColor Green

$badBundle = Select-String -Path "$root\frontend_dist\assets\index-*.js" -Pattern "localhost:8085" -Quiet
if ($badBundle) { throw "ERROR: localhost:8085 found in frontend_dist JS bundle!" }
Write-Host "[OK] Frontend bundle uses same-origin /api (no localhost:8085)." -ForegroundColor Green

$badSql = Select-String -Path "$root\database\PRODUCTION_DATABASE_MIGRATION.sql" -Pattern "DROP TABLE|LOCK TABLES|CREATE DATABASE" -Quiet
if ($badSql) { throw "ERROR: Destructive SQL statements found in migration SQL!" }
Write-Host "[OK] Production SQL migration is non-destructive." -ForegroundColor Green

Write-Host "=== Package validation PASSED ===" -ForegroundColor Green
