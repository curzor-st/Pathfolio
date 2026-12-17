# Production Deployment Guide
## Digital Student Portfolio Platform

This comprehensive guide outlines the end-to-end deployment, infrastructure configuration, database provisioning, and operational procedures for running the Digital Student Portfolio Platform in production environments.

---

## 📑 Table of Contents
1. [Architecture & Infrastructure Topology](#1-architecture--infrastructure-topology)
2. [Prerequisites & System Requirements](#2-prerequisites--system-requirements)
3. [Environment Configuration](#3-environment-configuration)
4. [Database Provisioning & Migrations](#4-database-provisioning--migrations)
   - [PostgreSQL (Supabase) Setup](#postgresql-supabase-setup)
   - [MongoDB Document Store Setup](#mongodb-document-store-setup)
   - [Supabase Storage Buckets Setup](#supabase-storage-buckets-setup)
5. [CORS & Domain Configuration](#5-cors--domain-configuration)
6. [Containerized Deployment (Docker & Compose)](#6-containerized-deployment-docker--compose)
7. [Direct Linux VM Deployment (PM2 & Nginx)](#7-direct-linux-vm-deployment-pm2--nginx)
8. [Cloud Platform Deployments (Render / Railway / Fly.io)](#8-cloud-platform-deployments-render--railway--flyio)
9. [Health Probes & Monitoring](#9-health-probes--monitoring)
10. [Security & Hardening Checklist](#10-security--hardening-checklist)
11. [Backup & Disaster Recovery](#11-backup--disaster-recovery)

---

## 1. Architecture & Infrastructure Topology

```
                              [ HTTPS Clients / Browsers ]
                                          │
                                          ▼
                         [ Nginx / Cloudflare Edge Proxy ]
                                (SSL, Gzip, DDoS)
                                          │
                                          ▼
                     [ Digital Student Portfolio API Gateway ]
                         (Express.js / Node.js 24 Alpine)
                      ┌───────────────────┼───────────────────┐
                      │                   │                   │
                      ▼                   ▼                   ▼
            [ PostgreSQL / Supabase ]  [ MongoDB Atlas ]  [ Supabase Storage ]
             - 14 Relational Tables    - Document Caches  - profile-images (public)
             - Row Level Security      - Resumes          - project-images (public)
             - Full-Text Search        - Aggregations     - certificates (private)
```

---

## 2. Prerequisites & System Requirements

| Component | Minimum Specification | Recommended Production |
|---|---|---|
| **CPU** | 1 vCPU | 2+ vCPUs |
| **RAM** | 1 GB RAM | 2–4 GB RAM |
| **Node.js** | v18.0.0 LTS | v24.x LTS |
| **PostgreSQL** | v15+ (via Supabase or RDS) | Supabase Managed PostgreSQL 15+ |
| **MongoDB** | v6.0+ (Optional companion store) | MongoDB Atlas 7.0 M10+ |
| **OS** | Alpine Linux 3.19 / Ubuntu 22.04 LTS | Ubuntu 24.04 LTS / Debian 12 |

---

## 3. Environment Configuration

The application validates all environment variables on boot using Zod (`src/config/env.js`). If any required variable is missing or malformed, the process exits with status code 1.

### Production Environment Variables Reference

```ini
# ==============================================================================
# SERVER CORE CONFIGURATION
# ==============================================================================
NODE_ENV=production
PORT=5000
HOST=0.0.0.0

# Strict production frontend origin for CORS (never set to '*' in production)
CORS_ORIGIN=https://portfolio.yourdomain.com

# Structured logging level (warn or info for production)
LOG_LEVEL=info

# ==============================================================================
# RATE LIMITING GUARDRAILS
# ==============================================================================
# General API rate window: 15 minutes (in ms)
RATE_LIMIT_WINDOW_MS=900000
# Max requests per window per IP
RATE_LIMIT_MAX=100

# Strict auth endpoint rate window: 15 minutes (in ms)
AUTH_RATE_LIMIT_WINDOW_MS=900000
# Max authentication attempts per window per IP
AUTH_RATE_LIMIT_MAX=10

# ==============================================================================
# SUPABASE PLATFORM (POSTGRESQL & STORAGE)
# ==============================================================================
# Supabase project URL (must start with https://)
SUPABASE_URL=https://your-project-id.supabase.co

# Supabase public anonymous API key (JWT)
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Supabase privileged Service Role key (NEVER expose to frontend or git)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# PostgreSQL direct connection string (pooled or port 5432)
DATABASE_URL=postgresql://postgres.your-project-id:your-db-password@aws-0-region.pooler.supabase.com:6543/postgres?pgbouncer=true

# ==============================================================================
# MONGODB DOCUMENT STORE (OPTIONAL / PRODUCTION COMPANION)
# ==============================================================================
MONGODB_URI=mongodb+srv://db_user:db_password@cluster0.abcde.mongodb.net/student_portfolio?retryWrites=true&w=majority&appName=PortfolioApp
```

---

## 4. Database Provisioning & Migrations

### PostgreSQL (Supabase) Setup

1. **Create Supabase Project**:
   Create a new project in the [Supabase Dashboard](https://database.new).
2. **Execute Ordered Migrations**:
   Run all migrations in `supabase/migrations/` in chronological order:
   ```bash
   # Option A: Using Supabase CLI
   supabase link --project-ref your-project-id
   supabase db push

   # Option B: Direct execution via psql
   export DATABASE_URL="postgresql://postgres:password@db.your-project.supabase.co:5432/postgres"
   
   psql "$DATABASE_URL" -f supabase/migrations/20261016140000_01_extensions_and_enums.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261016140001_02_create_tables_and_constraints.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261016140002_03_create_indexes.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261016140003_04_create_triggers_and_functions.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261016140004_05_row_level_security.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261016140005_06_add_profile_academic_fields.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261016140006_07_projects_and_skills_enhancements.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261016140007_08_phase5_achievements_and_privacy.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261016140008_09_storage_buckets_and_policies.sql
   ```
3. **Verify Row Level Security (RLS)**:
   Ensure all 14 tables have RLS enabled:
   ```sql
   SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
   ```
4. **Bootstrap Initial Administrator**:
   ```bash
   node scripts/bootstrap-admin.js \
     --email="admin@yourinstitution.edu" \
     --password="SuperSecureAdminPassword123!" \
     --first="System" \
     --last="Administrator"
   ```

### MongoDB Document Store Setup

1. **Provision MongoDB Atlas Cluster**:
   - Create an M10+ dedicated cluster or serverless instance in the same cloud region as your backend/Supabase database.
2. **Configure Network Security**:
   - In Atlas Network Access, add the static IP addresses of your backend hosts (or `0.0.0.0/0` with strong authentication if using dynamic container IPs).
3. **Create Database User**:
   - Create a least-privilege user with `readWrite` permissions on the `student_portfolio` database.
4. **Connection URI**:
   - Set `MONGODB_URI` in your production environment variables.

### Supabase Storage Buckets Setup

Storage buckets are configured via `supabase/migrations/20261016140008_09_storage_buckets_and_policies.sql`. Verify in Supabase Studio:
- `profile-images`: Public bucket, 2 MB max, image MIME types.
- `project-images`: Public bucket, 5 MB max, image MIME types.
- `certificates`: **Private** bucket, 10 MB max, PDF and image MIME types.

---

## 5. CORS & Domain Configuration

In production, wildcard origins (`*`) are strictly prohibited. 

Configure `CORS_ORIGIN` to match your registered frontend domains:
```ini
# Single domain
CORS_ORIGIN=https://portfolio.yourinstitution.edu

# Multiple domains (comma-separated, handled dynamically)
CORS_ORIGIN=https://portfolio.yourinstitution.edu,https://admin.yourinstitution.edu
```

CORS preflight checks will automatically validate `Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials: true`, and standard HTTP methods (`GET, POST, PUT, PATCH, DELETE, OPTIONS`).

---

## 6. Containerized Deployment (Docker & Compose)

### 1. Build Production Docker Image
```bash
docker build -t portfolio-backend:latest .
```

### 2. Verify Container Healthcheck Locally
```bash
docker run -d \
  --name portfolio-test \
  -p 5000:5000 \
  --env-file .env \
  portfolio-backend:latest

# Inspect health status
docker inspect --format='{{json .State.Health.Status}}' portfolio-test
```

### 3. Deploy with Docker Compose
```bash
# Start background services
docker compose -f docker-compose.yml up -d

# Check service logs
docker compose logs -f api
```

---

## 7. Direct Linux VM Deployment (PM2 & Nginx)

For deployments on Ubuntu/Debian virtual machines (AWS EC2, DigitalOcean Droplet, Linode):

### 1. Install Node.js 24 LTS and PM2
```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs nginx certbot python3-certbot-nginx
sudo npm install -g pm2
```

### 2. Setup Application Directory
```bash
sudo mkdir -p /var/www/portfolio-platform
sudo chown -R $USER:$USER /var/www/portfolio-platform
cd /var/www/portfolio-platform

# Clone repository or upload release bundle
git clone https://github.com/your-org/portfolio-platform.git .
npm ci --omit=dev
npm run build
```

### 3. Configure PM2 Process Manager (`ecosystem.config.cjs`)
```javascript
module.exports = {
  apps: [{
    name: 'portfolio-api',
    script: 'src/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    }
  }]
};
```

```bash
# Start process cluster
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

### 4. Configure Nginx Reverse Proxy with SSL
Create `/etc/nginx/sites-available/portfolio.conf`:

```nginx
server {
    listen 80;
    server_name portfolio.yourinstitution.edu;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name portfolio.yourinstitution.edu;

    ssl_certificate /etc/letsencrypt/live/portfolio.yourinstitution.edu/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/portfolio.yourinstitution.edu/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Gzip Compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # Security Headers
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Max body upload size for certificate proofs
    client_max_body_size 12M;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/portfolio.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d portfolio.yourinstitution.edu
```

---

## 8. Cloud Platform Deployments (Render / Railway / Fly.io)

### Render Deployment
1. Create a **Web Service** pointing to the repository.
2. Set Environment to **Node**.
3. **Build Command**: `npm install && npm run build`
4. **Start Command**: `node src/server.js`
5. Configure Environment Variables in the Render dashboard.
6. Set Health Check path to `/api/v1/health`.

### Railway Deployment
1. Connect GitHub repository.
2. Railway detects Dockerfile automatically.
3. Add a PostgreSQL / MongoDB database service from the Railway templates or connect external Supabase/Atlas URIs.
4. Set variables in the **Variables** tab.

---

## 9. Health Probes & Monitoring

The platform provides dual observability endpoints:

### Liveness Probe (`GET /api/v1/health`)
- Checks process uptime, Node.js version, memory consumption, and active timestamp.
- Fast execution with zero external I/O.
- Returns `200 OK`.
- Recommended probe interval: 15–30 seconds.

### Readiness Probe (`GET /api/v1/ready`)
- Probes live connectivity against both Supabase (PostgreSQL) and MongoDB (if enabled).
- Returns:
  - `200 OK` with database health states when fully operational.
  - `503 Service Unavailable` if primary database is unreachable.
- Recommended probe interval: 30–60 seconds.

---

## 10. Security & Hardening Checklist

- [x] **No Hardcoded Secrets**: All keys, passwords, and tokens are read exclusively from environment variables.
- [x] **Privileged Credentials Isolation**: `SUPABASE_SERVICE_ROLE_KEY` is restricted strictly to backend server code.
- [x] **Input Sanitization**: `mongoSanitize` middleware strips dangerous query operators (`$`, `.`) from requests to defend against NoSQL injection.
- [x] **Strict Validation**: All endpoints enforce Zod schemas for body, query params, and route parameters.
- [x] **Binary Magic Bytes Sniffing**: Storage uploads inspect true binary file signatures (JPEG, PNG, WebP, GIF, PDF) and block executables.
- [x] **UUID Namespacing**: File uploads use safe cryptographically generated UUIDs under user ID folders.
- [x] **Rate Limiting**: Active protection against brute-force attacks on sensitive auth routes (`/api/v1/auth/*`) and general endpoints.
- [x] **PII Log Redaction**: Pino logger scrubs passwords, tokens, cookies, and secret headers.
- [x] **Row Level Security (RLS)**: PostgreSQL enforces data isolation at the engine level.
- [x] **Admin Route Guards**: Strict RBAC verifies database-persisted roles before allowing admin or recruiter actions.

---

## 11. Backup & Disaster Recovery

### PostgreSQL / Supabase
- **Automated Backups**: Enable Daily / Point-in-Time Recovery (PITR) in Supabase Pro settings.
- **Manual Logical Backup**:
  ```bash
  pg_dump "$DATABASE_URL" --clean --if-exists -F c -b -v -f portfolio_backup_$(date +%Y%m%d).dump
  ```

### MongoDB
- **Atlas Cloud Backups**: Configure continuous snapshot backup policies in Atlas.
- **Manual Dump**:
  ```bash
  mongodump --uri="$MONGODB_URI" --archive="mongo_backup_$(date +%Y%m%d).gz" --gzip
  ```

### Disaster Recovery Rollback Strategy
1. If a migration fails, inspect `supabase/migrations/` and apply target rollback scripts.
2. For container rollbacks, deploy the previous immutable Docker tag (`portfolio-backend:v1.X.X`).
