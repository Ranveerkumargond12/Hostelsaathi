# HostelSaathi – Backup and Recovery Guide
## Production Operations Runbook

**Date:** 2026-11-28  
**Version:** 1.0.0  
**Applies to:** Local Docker + Hostinger Production  

---

## 1. Overview

This guide covers:
1. Database backup procedures
2. File backup procedures
3. Recovery procedures (database restore, full application restore)
4. Disaster recovery scenarios
5. Health monitoring setup

> [!CAUTION]
> Never run `docker compose down --volumes` — this deletes the MySQL volume and all data permanently.  
> Always create a backup before any schema migration or data change.

---

## 2. Database Backup (Local Docker)

### 2.1 Manual Full Backup

```powershell
# Create a timestamped backup
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = "C:\Hostel Sathi\backups\hostelsaathi_$timestamp.sql"
New-Item -ItemType Directory -Force -Path "C:\Hostel Sathi\backups"
docker exec -e MYSQL_PWD=HostelSaathi_DB_2026! hostelsaathi-db mysqldump `
  --single-transaction --routines --triggers --events `
  -u hostelsaathi_user hostelsaathi > $backupFile
Write-Host "Backup saved to: $backupFile"
```

### 2.2 Verify Backup Integrity

```powershell
# Check file size (should be > 50KB for a healthy backup)
$backup = "C:\Hostel Sathi\backups\hostelsaathi_YYYYMMDD_HHMMSS.sql"
(Get-Item $backup).Length
# Check for expected tables in backup
Select-String "CREATE TABLE" $backup | Measure-Object
# Should show 22 tables
```

### 2.3 Schema-Only Backup (no data)

```powershell
docker exec -e MYSQL_PWD=HostelSaathi_DB_2026! hostelsaathi-db mysqldump `
  --no-data --routines --triggers `
  -u hostelsaathi_user hostelsaathi > "C:\Hostel Sathi\backups\schema_only.sql"
```

### 2.4 Automated Daily Backup (Windows Task Scheduler)

Create `C:\Hostel Sathi\scripts\backup.ps1`:

```powershell
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupDir = "C:\Hostel Sathi\backups"
New-Item -ItemType Directory -Force -Path $backupDir
$backupFile = "$backupDir\hostelsaathi_$timestamp.sql"
docker exec -e MYSQL_PWD=HostelSaathi_DB_2026! hostelsaathi-db mysqldump `
  --single-transaction -u hostelsaathi_user hostelsaathi > $backupFile

# Keep only last 7 days of backups
Get-ChildItem $backupDir -Filter "*.sql" |
  Sort-Object LastWriteTime -Descending |
  Select-Object -Skip 7 |
  Remove-Item
Write-Host "[$(Get-Date)] Backup complete: $backupFile"
```

Schedule via Task Scheduler: Daily at 02:00, run `powershell.exe -File "C:\Hostel Sathi\scripts\backup.ps1"`.

---

## 3. Database Backup (Hostinger Production)

### 3.1 Hostinger Automated Backup

Hostinger Business/Premium plans include automated daily backups.

Enable via: **Hostinger Panel → Hosting → Backups → Automatic Backups**

Recommended settings:
- Frequency: Daily
- Retention: 7 days
- Include: Files + Database

### 3.2 Manual Export via phpMyAdmin

1. Log in to Hostinger → phpMyAdmin
2. Select `hostelsaathi` database
3. Click **Export** → **Quick** → **SQL** → **Go**
4. Save the `.sql` file securely

### 3.3 Manual Export via SSH (if available)

```bash
mysqldump --single-transaction --routines \
  -h localhost -u u123456789_user -p'YourPassword' \
  u123456789_hostelsaathi > /home/u123456789/backups/hostelsaathi_$(date +%Y%m%d).sql
```

---

## 4. Uploaded Files Backup

The `/uploads/` directory contains hostel images and documents uploaded by owners.

### Local Docker

```powershell
# Backup uploads from Docker volume
docker exec hostelsaathi-backend tar -czf /tmp/uploads_backup.tar.gz /var/www/html/uploads
docker cp hostelsaathi-backend:/tmp/uploads_backup.tar.gz "C:\Hostel Sathi\backups\uploads_$(Get-Date -Format 'yyyyMMdd').tar.gz"
```

### Hostinger Production

Use File Manager or FTP to download `public_html/uploads/` as a zip archive. Store securely offsite (Google Drive, AWS S3, etc.).

---

## 5. Database Restore Procedure

### 5.1 Local Docker Restore

```powershell
# Restore from backup file
$backupFile = "C:\Hostel Sathi\backups\hostelsaathi_YYYYMMDD_HHMMSS.sql"

# Step 1: Drop and recreate database (DESTRUCTIVE — confirm first)
docker exec -e MYSQL_PWD=HostelSaathi_DB_2026! hostelsaathi-db mysql `
  -u root -e "DROP DATABASE IF EXISTS hostelsaathi; CREATE DATABASE hostelsaathi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Step 2: Restore from backup
Get-Content $backupFile | docker exec -i -e MYSQL_PWD=HostelSaathi_DB_2026! hostelsaathi-db mysql `
  -u hostelsaathi_user hostelsaathi

# Step 3: Verify restore
docker exec -e MYSQL_PWD=HostelSaathi_DB_2026! hostelsaathi-db mysql `
  -u hostelsaathi_user hostelsaathi -e "SHOW TABLES; SELECT COUNT(*) as users FROM users;"
```

### 5.2 Hostinger Production Restore

**Option A: Hostinger Panel (Recommended)**
1. Go to Hostinger Panel → Backups
2. Select the backup date
3. Click **Restore** → Confirm

**Option B: phpMyAdmin**
1. Open phpMyAdmin
2. Select database → **Import** → Choose the `.sql` file → **Go**

**Option C: SSH**
```bash
mysql -h localhost -u u123456789_user -p'YourPassword' u123456789_hostelsaathi < /path/to/backup.sql
```

---

## 6. Full Application Recovery (Disaster Scenario)

> [!WARNING]
> Use this procedure only if the application is completely inaccessible or corrupted.

### Local Docker Full Recovery

```powershell
# Step 1: Stop containers (do NOT use --volumes)
docker compose stop

# Step 2: Check if DB volume still has data
docker exec hostelsaathi-db mysql -u root -e "SHOW DATABASES;" 2>&1

# Step 3: If DB data intact, restart containers
docker compose start

# Step 4: If DB volume lost, restore from backup
# (follow Section 5.1 above)

# Step 5: Verify all containers healthy
docker compose ps

# Step 6: Run health checks
Invoke-WebRequest -Uri http://localhost:8085/api/auth/login.php -Method GET
```

### Hostinger Full Recovery

1. **Activate Hostinger backup** (Panel → Backups → Restore)
2. **Re-upload PHP files** if file restore fails (use the `hostinger-deploy/` package)
3. **Verify `.env`** is in place outside `public_html/`
4. **Test a critical API** (login, hostel search) after restore

---

## 7. Error Log Locations

### Local Docker

```powershell
# PHP/Apache error log (backend)
docker logs hostelsaathi-backend 2>&1 | Select-Object -Last 50

# MySQL error log
docker logs hostelsaathi-db 2>&1 | Select-Object -Last 50

# Nginx access + error log (frontend)
docker logs hostelsaathi-frontend 2>&1 | Select-Object -Last 50

# Real-time log tailing
docker logs -f hostelsaathi-backend
```

### Hostinger Production

- PHP errors: `public_html/logs/error.log` (or Hostinger Panel → Error Logs)
- Apache access log: Available in Hostinger Panel → Logs

---

## 8. Health Monitoring Setup

### 8.1 UptimeRobot (Free)

1. Create a free account at https://uptimerobot.com
2. Add monitor: **HTTP(S)** → `https://yourdomain.com/api/hostels/list.php`
3. Set check interval: 5 minutes
4. Alert email: your@email.com
5. Add additional monitors:
   - `https://yourdomain.com` (frontend)
   - `https://yourdomain.com/api/auth/login.php`

### 8.2 Local Container Health Checks

The `docker-compose.yml` includes health checks for all 3 containers:
- Frontend: HTTP GET to Nginx
- Backend: HTTP GET to `/api/hostels/list.php`
- DB: `mysqladmin ping`

Check health status:
```powershell
docker compose ps
# HEALTH column should show: healthy
```

### 8.3 Manual Health Check Script

```powershell
# Quick health check for all services
$backend = Invoke-WebRequest -Uri http://localhost:8085/api/hostels/list.php -UseBasicParsing
Write-Host "Backend: HTTP $($backend.StatusCode)"

$frontend = Invoke-WebRequest -Uri http://localhost:5173 -UseBasicParsing
Write-Host "Frontend: HTTP $($frontend.StatusCode)"

docker exec -e MYSQL_PWD=HostelSaathi_DB_2026! hostelsaathi-db mysqladmin ping -u hostelsaathi_user 2>&1
```

---

## 9. Pre-Maintenance Checklist

Before any maintenance, schema migration, or update:

```
[ ] Create full database backup (Section 2.1)
[ ] Create uploads directory backup (Section 4)
[ ] Note current Git commit hash: git rev-parse HEAD
[ ] Record container state: docker compose ps
[ ] Notify users (if applicable)
[ ] Schedule maintenance window (off-peak: 02:00-04:00)
```

---

## 10. Quick Reference — Key Commands

| Task | Command |
|---|---|
| Backup DB (Docker) | `docker exec -e MYSQL_PWD=HostelSaathi_DB_2026! hostelsaathi-db mysqldump -u hostelsaathi_user hostelsaathi > backup.sql` |
| Check containers | `docker compose ps` |
| Tail backend logs | `docker logs -f hostelsaathi-backend` |
| Check DB tables | `docker exec -e MYSQL_PWD=... hostelsaathi-db mysql -u hostelsaathi_user hostelsaathi -e "SHOW TABLES;"` |
| Check row counts | `docker exec -e MYSQL_PWD=... hostelsaathi-db mysql -u hostelsaathi_user hostelsaathi -e "SELECT COUNT(*) FROM users; SELECT COUNT(*) FROM bookings; SELECT COUNT(*) FROM payments;"` |
| Restart all | `docker compose restart` |
| Check memory usage | `docker stats --no-stream` |

---

*Guide generated: 2026-11-28 | HostelSaathi Phase 9 Operations Runbook*
