# Aerospace ERP — Complete Deployment Guide

> **Version:** 2.0 | **Last Updated:** September 2026
> **System:** Aerospace & Defense ERP (12 Microservices + Next.js Frontend)

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Server Requirements](#2-server-requirements)
3. [Deployment Options](#3-deployment-options)
4. [Software Prerequisites](#4-software-prerequisites)
5. [Database Configuration](#5-database-configuration)
6. [Backend Deployment](#6-backend-deployment)
7. [Frontend Deployment](#7-frontend-deployment)
8. [File System Configuration](#8-file-system-configuration)
9. [Security Configuration](#9-security-configuration)
10. [Performance Tuning](#10-performance-tuning)
11. [Backup & Recovery](#11-backup--recovery)
12. [Monitoring & Maintenance](#12-monitoring--maintenance)
13. [Troubleshooting](#13-troubleshooting)
14. [Client Handover Checklist](#14-client-handover-checklist)
15. [Database Migrations & Seeders](#15-database-migrations--seeders)
16. [Quick Reference Commands](#16-quick-reference-commands)

---

## 1. System Overview

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                       │
│                http://client-domain.com:3000                │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTPS
┌─────────────────────────▼───────────────────────────────────┐
│                    NGINX (Reverse Proxy)                    │
│               SSL termination + Load balancing              │
└──────┬──────────────────────────────────────────┬───────────┘
       │ :3000                                     │ :4000
┌──────▼──────┐                          ┌────────▼────────┐
│   FRONTEND  │                          │    GATEWAY      │
│  Next.js    │                          │  Express.js     │
│  (PM2)      │                          │  (PM2)          │
└─────────────┘                          └──┬──┬──┬──┬──┬──┘
                                            │  │  │  │  │
                    ┌───────────────────────┘  │  │  │  └──────────────────┐
                    │                          │  │  │                     │
         ┌──────────▼──────────┐    ┌──────────▼──▼──▼──────────┐         │
         │    AUTH SERVICE     │    │    MICROSERVICES (10)     │         │
         │    Port 4001        │    │    Ports 4003-4012        │         │
         │    JWT + RBAC       │    │    Material/Sales/Eng/    │         │
         └──────────┬──────────┘    │    Production/Quality/    │         │
                    │               │    Maintenance/Training/  │         │
                    │               │    Settings/Notification  │         │
                    │               └────────────┬──────────────┘         │
                    │                            │                        │
         ┌──────────▼────────────────────────────▼────────────────────┐   │
         │                    DATA LAYER                              │   │
         │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐   │   │
         │  │ PostgreSQL  │  │    Redis     │  │   File Storage  │   │   │
         │  │  Port 5432  │  │  Port 6379   │  │  /uploads/      │   │   │
         │  │  Main DB    │  │  Cache       │  │  Documents      │   │   │
         │  └─────────────┘  └─────────────┘  └─────────────────┘   │   │
         └───────────────────────────────────────────────────────────┘   │
```

### Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | Next.js 14+ | React SSR/SSG, UI |
| Backend Gateway | Express.js | API routing, rate limiting |
| Microservices | Express.js | Business logic (12 services) |
| Database | PostgreSQL 14+ | Primary data store |
| Cache | Redis 6+ | Session, permission cache |
| Process Manager | PM2 | Node.js process management |
| File Storage | Local/Cloud | Documents, images, reports |

### Port Allocation

| Service | Port | URL |
|---------|------|-----|
| Gateway | 4000 | http://domain:4000 |
| Auth Service | 4001 | http://domain:4001 |
| File Service | 4003 | http://domain:4003 |
| Material Service | 4004 | http://domain:4004 |
| Sales Service | 4005 | http://domain:4005 |
| Engineering Service | 4006 | http://domain:4006 |
| Production Service | 4007 | http://domain:4007 |
| Maintenance Service | 4008 | http://domain:4008 |
| Quality Service | 4009 | http://domain:4009 |
| Settings Service | 4010 | http://domain:4010 |
| Training Service | 4011 | http://domain:4011 |
| Notification Service | 4012 | http://domain:4012 |
| Frontend | 3000 | http://domain:3000 |

---

## 2. Server Requirements

### Minimum Requirements (Development / Small Team ≤ 10 Users)

| Component | Specification |
|-----------|---------------|
| **CPU** | 2 cores, 2.4 GHz (Intel Xeon / AMD EPYC) |
| **RAM** | 4 GB |
| **Storage** | 40 GB SSD |
| **Network** | 100 Mbps |
| **OS** | Ubuntu 20.04 LTS / CentOS 8 / Amazon Linux 2 |
| **Database** | PostgreSQL 14+ (shared with app server) |

### Recommended Production (Medium Team 10-50 Users)

| Component | Specification |
|-----------|---------------|
| **CPU** | 4 cores, 3.0 GHz (Intel Xeon Gold / AMD EPYC) |
| **RAM** | 8 GB |
| **Storage** | 100 GB SSD |
| **Network** | 1 Gbps |
| **OS** | Ubuntu 22.04 LTS |
| **Database** | PostgreSQL 14+ (dedicated instance) |

### High Performance Production (Large Team 50-200+ Users)

| Component | Specification |
|-----------|---------------|
| **CPU** | 8+ cores, 3.5 GHz (Intel Xeon Platinum / AMD EPYC) |
| **RAM** | 16-32 GB |
| **Storage** | 200+ GB NVMe SSD |
| **Network** | 1 Gbps+ |
| **OS** | Ubuntu 22.04 LTS / Amazon Linux 2023 |
| **Database** | PostgreSQL 14+ (managed: AWS RDS / Azure DB) |

### Enterprise / High Availability (200+ Users, Millions of Records)

| Component | Specification |
|-----------|---------------|
| **CPU** | 16+ cores, 3.5+ GHz |
| **RAM** | 32-64 GB |
| **Storage** | 500+ GB NVMe SSD (RAID 10) |
| **Network** | 10 Gbps |
| **Database** | PostgreSQL 14+ (clustered / managed) |
| **Cache** | Redis Cluster (3+ nodes) |
| **Load Balancer** | AWS ALB / Nginx upstream |
| **Backup** | Automated daily + point-in-time recovery |

### Database Sizing Guide

| Users | Records/Year | DB Size (5 Years) | Recommended RAM |
|-------|--------------|-------------------|-----------------|
| 1-10 | 10,000-50,000 | 5-20 GB | 4 GB |
| 10-50 | 50,000-200,000 | 20-100 GB | 8 GB |
| 50-200 | 200,000-1,000,000 | 100-500 GB | 16 GB |
| 200+ | 1,000,000+ | 500+ GB | 32+ GB |

**Growth Estimate per Module:**

| Module | Records/User/Year | Avg Size/Record |
|--------|-------------------|-----------------|
| Quality Plans | 50-200 | 2 KB |
| Inspection Readings | 500-5,000 | 1 KB |
| Purchase Orders | 100-500 | 3 KB |
| Route Cards | 200-1,000 | 4 KB |
| Log Entries | 1,000-10,000 | 2 KB |
| FAI Reports | 50-200 | 5 KB |
| Documents (files) | 100-500 | 50 KB avg |

---

## 3. Deployment Options

### Option A: On-Premise (Client's Own Server)

**Best for:** Clients with existing IT infrastructure, data sensitivity requirements

```
┌─────────────────────────────────┐
│     CLIENT'S DATA CENTER        │
│  ┌───────────────────────────┐  │
│  │   Physical/Virtual Server │  │
│  │   Ubuntu 22.04 LTS        │  │
│  │   8GB RAM, 4 Core         │  │
│  │   100GB SSD               │  │
│  │                           │  │
│  │   ┌─────────────────┐     │  │
│  │   │ Aerospace ERP   │     │  │
│  │   │ (12 Services)   │     │  │
│  │   └─────────────────┘     │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

**Pros:**
- Full data control
- One-time hardware cost
- No recurring cloud fees

**Cons:**
- Client manages hardware/backup
- No automatic scaling
- Single point of failure

### Option B: AWS EC2

**Best for:** Scalability, reliability, managed infrastructure

```bash
# Recommended EC2 Instance Types
t3.medium   (2 vCPU, 4 GB)   - Small team (₹3,500/month)
t3.large    (2 vCPU, 8 GB)   - Medium team (₹7,000/month)
t3.xlarge   (4 vCPU, 16 GB)  - Large team (₹14,000/month)
m5.xlarge   (4 vCPU, 16 GB)  - High performance (₹16,000/month)
m5.2xlarge  (8 vCPU, 32 GB)  - Enterprise (₹32,000/month)
```

**AWS Stack:**
```
EC2 (App Server) + RDS (PostgreSQL) + ElastiCache (Redis) + S3 (Files) + CloudFront (CDN)
```

**Estimated Monthly Cost (AWS):**

| Component | Small (10 users) | Medium (50 users) | Large (200 users) |
|-----------|------------------|-------------------|-------------------|
| EC2 | ₹3,500 | ₹14,000 | ₹32,000 |
| RDS | ₹2,500 | ₹8,000 | ₹25,000 |
| ElastiCache | ₹1,500 | ₹4,000 | ₹10,000 |
| S3 + CloudFront | ₹500 | ₹2,000 | ₹5,000 |
| **Total** | **₹8,000** | **₹28,000** | **₹72,000** |

### Option C: Azure

**Best for:** Microsoft ecosystem clients

```bash
# Recommended Azure VMs
Standard_B2s   (2 vCPU, 4 GB)   - Small team
Standard_B2ms  (2 vCPU, 8 GB)   - Medium team
Standard_D4s_v3 (4 vCPU, 16 GB) - Large team
```

**Azure Stack:**
```
Azure VM + Azure Database for PostgreSQL + Azure Cache for Redis + Blob Storage + CDN
```

### Option D: Google Cloud Platform

**Best for:** GCP ecosystem clients

```bash
# Recommended GCP VMs
e2-medium   (2 vCPU, 4 GB)   - Small team
e2-standard-4 (4 vCPU, 16 GB) - Medium team
```

### Option E: DigitalOcean / Linode / Vultr

**Best for:** Budget-friendly, simple setup

```
DigitalOcean Droplet:
- Regular: 4 GB RAM, 2 vCPU = $20/month
- Regular: 8 GB RAM, 4 vCPU = $40/month
- Premium: 16 GB RAM, 4 vCPU = $80/month
```

### Option F: Docker Deployment

**Best for:** Consistent environments, easy updates

```yaml
# docker-compose.yml
version: '3.8'
services:
  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: aerospace_erp
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  gateway:
    build: ./backend/apps/gateway
    ports:
      - "4000:4000"
    depends_on:
      - postgres
      - redis

  auth-service:
    build: ./backend/apps/auth-service
    depends_on:
      - postgres
      - redis

  # ... (12 services total)

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"

volumes:
  pgdata:
```

### Option G: Kubernetes (Enterprise)

**Best for:** 200+ users, high availability, auto-scaling

```yaml
# k8s deployment summary
- Deployment: 12 microservices (2 replicas each)
- Service: ClusterIP for internal, LoadBalancer for gateway
- ConfigMap: Environment variables
- Secret: Database passwords, JWT secrets
- PVC: Persistent storage for uploads
- HPA: Auto-scaling based on CPU/memory
```

---

## 4. Software Prerequisites

### Required Software

| Software | Version | Purpose | Install Command (Ubuntu) |
|----------|---------|---------|--------------------------|
| Node.js | ≥ 18.x LTS | Runtime | `curl -fsSL https://deb.nodesource.com/setup_18.x \| sudo -E bash - && sudo apt-get install -y nodejs` |
| PostgreSQL | ≥ 14.x | Database | `sudo apt-get install -y postgresql postgresql-contrib` |
| Redis | ≥ 6.x | Cache | `sudo apt-get install -y redis-server` |
| PM2 | latest | Process manager | `sudo npm install -g pm2` |
| Git | latest | Version control | `sudo apt-get install -y git` |
| Nginx | latest | Reverse proxy | `sudo apt-get install -y nginx` |

### Optional Software

| Software | Version | Purpose |
|----------|---------|---------|
| Certbot | latest | SSL certificates |
| Kafka | ≥ 3.x | Real-time notifications |
| Docker | ≥ 20.x | Containerized deployment |

### Node.js Installation (All OS)

```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# CentOS/RHEL
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# macOS
brew install node@18

# Verify
node --version  # Should show v18.x.x or higher
npm --version   # Should show 9.x.x or higher
```

---

## 5. Database Configuration

### PostgreSQL Setup

```bash
# Install PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib

# Start and enable
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql
```

```sql
-- Create database
CREATE DATABASE aerospace_erp;

-- Create user (for production)
CREATE USER aerospace_user WITH PASSWORD 'your_secure_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE aerospace_erp TO aerospace_user;

-- Increase lock limit (CRITICAL for 12 microservices)
ALTER SYSTEM SET max_locks_per_transaction = 256;
SELECT pg_reload_conf();

-- Exit
\q
```

### PostgreSQL Performance Tuning

Edit `/etc/postgresql/*/main/postgresql.conf`:

```ini
# Memory
shared_buffers = 2GB              # 25% of RAM
effective_cache_size = 6GB        # 75% of RAM
work_mem = 64MB
maintenance_work_mem = 512MB

# Connections
max_connections = 100

# Locks (CRITICAL for microservices)
max_locks_per_transaction = 256

# Write Ahead Log
wal_buffers = 64MB
checkpoint_completion_target = 0.9

# Query Planner
random_page_cost = 1.1            # SSD storage
effective_io_concurrency = 200    # SSD storage
```

### Redis Setup

```bash
# Install Redis
sudo apt-get install -y redis-server

# Configure
sudo sed -i 's/bind 127.0.0.1/bind 127.0.0.1/' /etc/redis/redis.conf
sudo sed -i 's/maxmemory <bytes>/maxmemory 256mb/' /etc/redis/redis.conf
sudo sed -i 's/maxmemory-policy .*/maxmemory-policy allkeys-lru/' /etc/redis/redis.conf

# Start
sudo systemctl restart redis-server
sudo systemctl enable redis-server

# Verify
redis-cli ping  # Should return PONG
```

### Database Backup Script

```bash
#!/bin/bash
# /opt/scripts/backup-db.sh

BACKUP_DIR="/opt/backups/database"
DB_NAME="aerospace_erp"
DB_USER="postgres"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Dump database
pg_dump -U $DB_USER $DB_NAME | gzip > "$BACKUP_DIR/aerospace_erp_$DATE.sql.gz"

# Keep last 30 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

echo "Backup completed: $BACKUP_DIR/aerospace_erp_$DATE.sql.gz"
```

```bash
# Add to crontab (daily at 2 AM)
crontab -e
0 2 * * * /opt/scripts/backup-db.sh
```

---

## 6. Backend Deployment

### Step 1: Clone and Install

```bash
# Clone repository
cd /home/aerospace
git clone https://github.com/SanjayJury/aerospace_backend.git AERO
cd AERO

# Install dependencies
npm install
```

### Step 2: Environment Configuration

```bash
# Create .env file
cat > .env << 'EOF'
# === DATABASE ===
DB_HOST=localhost
DB_PORT=5432
DB_NAME=aerospace_erp
DB_USER=postgres
DB_PASSWORD=your_secure_password_here

# === SERVICE PORTS ===
GATEWAY_PORT=4000
AUTH_SERVICE_PORT=4001
FILE_SERVICE_PORT=4003
MATERIAL_SERVICE_PORT=4004
SALES_SERVICE_PORT=4005
ENGINEERING_SERVICE_PORT=4006
PRODUCTION_SERVICE_PORT=4007
MAINTENANCE_SERVICE_PORT=4008
QUALITY_SERVICE_PORT=4009
SETTINGS_SERVICE_PORT=4010
TRAINING_SERVICE_PORT=4011
NOTIFICATION_SERVICE_PORT=4012

# === SECURITY (CHANGE THESE!) ===
JWT_SECRET=generate_with_openssl_rand_hex_32
JWT_ACCESS_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d
INTERNAL_API_KEY=generate_with_openssl_rand_hex_16
ENCRYPTION_KEY=generate_with_openssl_rand_hex_32

# === REDIS ===
REDIS_URL=redis://localhost:6379

# === KAFKA (Optional) ===
KAFKA_BROKER=localhost:9092
KAFKA_CLIENT_ID=aerospace-erp

# === NODE ===
NODE_ENV=production
EOF

# Generate secure secrets
echo "JWT_SECRET=$(openssl rand -hex 32)"
echo "INTERNAL_API_KEY=$(openssl rand -hex 16)"
echo "ENCRYPTION_KEY=$(openssl rand -hex 32)"
```

### Step 3: Migrate & Seed Initial Data

Schema first, data second (full flow in section 15):

```bash
# 1) Create the schema — MUST run before seeding
npm run migrate

# 2) Initial data (both idempotent — safe to run again)
npm run seed:initial        # departments, roles, users (incl. super-admin)
npm run seed:permissions    # full permission catalog

# Verify
psql -U postgres -d aerospace_erp -c "SELECT count(*) FROM permissions;"
# Should return 200+
```

> **Warning:** do not use `npm run seed:auth` on a database that has data —
> it force-drops and rebuilds the auth tables (users, roles, permissions…).

#### What `npm run migrate` does — where the code lives

| Step | Code |
|------|------|
| `npm run migrate` | `backend/package.json` script → runs `node scripts/migrate.js` |
| Service loop | `backend/scripts/migrate.js` — the `SERVICES` list (all 11); for each service it opens that service's own connection (`apps/<service>/src/config/database`) and points at its `apps/<service>/migrations/` folder |
| Engine | `backend/packages/shared-utils/src/migrations.js` — builds an **umzug** migrator per service and compares the folder's files against that service's `migrations_meta_<service>` table |
| Execute | files not yet recorded run in timestamp order — each file's `up(queryInterface, Sequelize)` is the only code that touches the schema |
| Record | after each file its name is written to `migrations_meta_<service>` → it never runs twice (a second `npm run migrate` prints `0 applied`) |
| Safety net | after the runner, `server.js` calls `sequelize.sync({ alter: true })` (e.g. `apps/material-service/src/server.js:63`) |

The same engine also runs on **every service boot**, right before sync
(`apps/material-service/src/server.js:60`) — so a plain `pm2 restart` applies
pending migrations too. Emergency kill switch: `MIGRATIONS_ENABLED=false`.
Full internals in [section 15](#15-database-migrations--seeders).

#### Adding a column (or a whole new table) later — material-service example

A schema change is always **model file + migration file + `npm run migrate`** —
nothing else in the codebase changes, the runner discovers `migrations/*.js`
by itself.

**A. Add one column to an existing table** (example: `gstin` on `customers`):

```bash
cd backend

# 1) Generate the migration — a ready-made addColumn file, just review it
npm run migrate:new -- material-service add-customers-gstin --table customers --column gstin --type 'STRING(15)'
#    (quote the type — in zsh, STRING(15) unquoted is parsed as a glob qualifier)
#    → apps/material-service/migrations/<YYYYMMDDHHMMSS>_add-customers-gstin.js
#      (up: addColumn / down: removeColumn — written by scripts/generate-migration.js,
#       with a comment naming the exact model file to update)

# 2) Mirror it in the model — apps/material-service/src/models/Customer.js:
#      gstin: { type: DataTypes.STRING(15), allowNull: true },

# 3) Apply (records the file in migrations_meta_material_service)
npm run migrate -- material-service

# 4) Verify — must list it as executed
npm run migrate:status
```

**B. Create a brand-new table** (example: `widgets`):

```bash
cd backend

# 1) Write the model  apps/material-service/src/models/Widget.js:
#      class Widget extends Model {}
#      Widget.init({ id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
#                    name: { type: DataTypes.STRING(200), allowNull: false } },
#                  { sequelize, tableName: 'widgets' })
#    and register it in src/models/index.js (require + export) so routes can use it

# 2) Generate the create-table migration FROM your model
npm run migrate:baseline -- material-service
#    → apps/material-service/migrations/<ts>_create_widgets.js
#      (header says GENERATED FROM MODELS: to_regclass existence guard, FK-ordered;
#       rewrites only its own generated files — never your migrate:new files)

# 3) Apply + verify
npm run migrate -- material-service
npm run migrate:status
```

Commit the **model and the migration together** in the same change. Ongoing
rules (append-only, `down` mirrors `up`, etc.) are in
[section 15 → Adding a schema change](#adding-a-schema-change-developer-convention).

### Step 4: Start Services

```bash
# Option A: Staggered start (recommended)
bash start-services.sh

# Option B: PM2 direct
npx pm2 delete all 2>/dev/null
npx pm2 start ecosystem.config.js
npx pm2 save

# Verify all services
npx pm2 list
```

### Step 5: Setup Auto-Restart

```bash
# Save PM2 process list
pm2 save

# Generate startup script
pm2 startup

# Follow the instructions (usually):
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp /home/$USER
```

---

## 7. Frontend Deployment

### Development

```bash
cd /home/aerospace/frontend
npm install
npm run dev
# Access at http://localhost:3000
```

### Production Build

```bash
cd /home/aerospace/frontend

# Create environment file
echo "NEXT_PUBLIC_API_URL=http://your-server-ip:4000/api/v1" > .env.local

# Build
npm run build

# Start with PM2
pm2 start npm --name "frontend" -- start -- -p 3000
pm2 save
```

### Nginx Configuration (Production)

```nginx
# /etc/nginx/sites-available/aerospace-erp

# Frontend
server {
    listen 80;
    server_name erp.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# API Gateway
server {
    listen 80;
    server_name api.yourdomain.com;

    client_max_body_size 50M;

    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/aerospace-erp /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d erp.yourdomain.com -d api.yourdomain.com

# Auto-renewal
sudo crontab -e
0 0,12 * * * python3 -c 'import random; import time; time.sleep(random.random() * 3600)' && certbot renew
```

---

## 8. File System Configuration

### Directory Structure

```
/home/aerospace/
├── AERO/                          # Backend
│   ├── apps/                      # 12 microservices
│   ├── uploads/                   # Uploaded files
│   │   ├── documents/             # General documents
│   │   ├── quality/               # Quality reports, FAI
│   │   ├── engineering/           # Drawings, BOMs
│   │   └── temp/                  # Temporary uploads
│   ├── logs/                      # Service logs
│   └── .env                       # Environment config
│
├── frontend/                      # Frontend
│   └── .env.local                 # Frontend config
│
└── backups/                       # Backups
    ├── database/                  # DB dumps
    └── files/                     # File backups
```

### Create Required Directories

```bash
# Create upload directories
mkdir -p /home/aerospace/AERO/uploads/{documents,quality,engineering,temp}
mkdir -p /home/aerospace/AERO/logs
mkdir -p /home/aerospace/backups/{database,files}

# Set permissions
chmod -R 755 /home/aerospace/AERO/uploads
chown -R $USER:$USER /home/aerospace/AERO/uploads
```

### File Upload Configuration

The system uses **dynamic file storage** — files are uploaded directly from the frontend via the File Service (Port 4003).

**Supported File Types:**

| Category | Extensions | Max Size |
|----------|------------|----------|
| Documents | pdf, doc, docx | 20 MB |
| Spreadsheets | xls, xlsx, csv | 20 MB |
| Images | jpg, jpeg, png, gif | 10 MB |
| Drawings | dwg, dxf | 50 MB |
| 3D Models | step, iges, stl | 100 MB |
| Reports | pdf, html | 20 MB |

**File Service Configuration:**

```javascript
// Already configured in file-service .env
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=104857600  // 100 MB
ALLOWED_TYPES=pdf,doc,docx,xls,xlsx,csv,jpg,jpeg,png,gif,dwg,dxf,step,iges,stl
```

### Cloud File Storage (Optional)

For production, configure S3-compatible storage:

```bash
# Add to file-service .env
FILE_STORAGE=s3
AWS_S3_BUCKET=aerospace-erp-files
AWS_S3_REGION=ap-south-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
```

### File Backup Script

```bash
#!/bin/bash
# /opt/scripts/backup-files.sh

SOURCE="/home/aerospace/AERO/uploads"
DEST="/home/aerospace/backups/files"
DATE=$(date +%Y%m%d)

mkdir -p $DEST

# Compress uploads
tar -czf "$DEST/uploads_$DATE.tar.gz" -C /home/aerospace/AERO uploads/

# Keep last 30 days
find $DEST -name "*.tar.gz" -mtime +30 -delete

echo "File backup completed: $DEST/uploads_$DATE.tar.gz"
```

```bash
# Add to crontab (daily at 3 AM)
0 3 * * * /opt/scripts/backup-files.sh
```

---

## 9. Security Configuration

### Firewall Setup

```bash
# Ubuntu UFW
sudo ufw allow 22     # SSH
sudo ufw allow 80     # HTTP
sudo ufw allow 443    # HTTPS
sudo ufw allow 3000   # Frontend (if direct access needed)
sudo ufw allow 4000   # API Gateway (if direct access needed)
sudo ufw enable

# CentOS firewalld
sudo firewall-cmd --permanent --add-port=22/tcp
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --permanent --add-port=443/tcp
sudo firewall-cmd --reload
```

### Environment Variables Security

**Never commit .env to version control.** Add to `.gitignore`:

```gitignore
.env
.env.local
.env.production
```

### JWT Secret Generation

```bash
# Generate secure JWT secret
openssl rand -hex 32
# Output: 64-character hex string

# Generate encryption key
openssl rand -hex 32
```

### Database Security

```sql
-- Create limited user for application
CREATE USER aerospace_app WITH PASSWORD 'secure_password_here';
GRANT CONNECT ON DATABASE aerospace_erp TO aerospace_app;
GRANT USAGE ON SCHEMA public TO aerospace_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO aerospace_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO aerospace_app;
```

### RBAC Configuration

The system has 3-layer RBAC:

1. **Role Permissions** — Inherited from role
2. **User Overrides** — Per-user CRUD flags
3. **Module Access** — Sidebar visibility

Default roles: System Admin, QA Inspector, Procurement Officer, Shop Floor Supervisor, Program Manager

---

## 10. Performance Tuning

### PM2 Cluster Mode

```javascript
// ecosystem.config.js modification for cluster
module.exports = {
  apps: [
    {
      name: 'gateway',
      script: './apps/gateway/src/server.js',
      instances: 2,          // Use 2 instances
      exec_mode: 'cluster',  // Cluster mode
      env_production: {
        NODE_ENV: 'production',
        PORT: 4000
      }
    },
    // ... other services
  ]
}
```

### Node.js Optimization

```bash
# Set Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=4096"

# Add to .bashrc for persistence
echo 'export NODE_OPTIONS="--max-old-space-size=4096"' >> ~/.bashrc
```

### Database Indexing

```sql
-- Add indexes for frequently queried columns
CREATE INDEX idx_quality_plan_product ON quality_plans(product_part_no);
CREATE INDEX idx_quality_plan_status ON quality_plans(approval_status);
CREATE INDEX idx_route_card_batch ON route_cards(batch_id);
CREATE INDEX idx_log_entry_route ON log_entries(route_card_no);
CREATE INDEX idx_purchase_order_status ON purchase_orders(status);
CREATE INDEX idx_permissions_slug ON permissions(slug);
CREATE INDEX idx_permissions_module ON permissions(module);
```

### Connection Pooling

```javascript
// In each service's database config
const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASSWORD, {
  host: DB_HOST,
  port: DB_PORT,
  dialect: 'postgres',
  pool: {
    max: 20,        // Maximum connections
    min: 5,         // Minimum connections
    acquire: 30000, // Acquisition timeout
    idle: 10000     // Idle timeout
  }
});
```

---

## 11. Backup & Recovery

### Automated Backup Script

```bash
#!/bin/bash
# /opt/scripts/full-backup.sh

BACKUP_DIR="/home/aerospace/backups"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="aerospace_erp"

mkdir -p $BACKUP_DIR/{database,files,config}

# 1. Database backup
echo "Backing up database..."
pg_dump -U postgres $DB_NAME | gzip > "$BACKUP_DIR/database/db_$DATE.sql.gz"

# 2. Files backup
echo "Backing up files..."
tar -czf "$BACKUP_DIR/files/files_$DATE.tar.gz" -C /home/aerospace/AERO uploads/

# 3. Config backup
echo "Backing up config..."
cp /home/aerospace/AERO/.env "$BACKUP_DIR/config/env_$DATE"
cp /home/aerospace/frontend/.env.local "$BACKUP_DIR/config/frontend_$DATE"

# 4. Cleanup old backups (keep 30 days)
find $BACKUP_DIR -name "*.gz" -mtime +30 -delete
find $BACKUP_DIR -name "env_*" -mtime +30 -delete

echo "Backup completed: $BACKUP_DIR"
echo "Database: db_$DATE.sql.gz"
echo "Files: files_$DATE.tar.gz"
echo "Config: env_$DATE"
```

### Recovery Procedure

```bash
# 1. Restore database
gunzip -c /home/aerospace/backups/database/db_20260917.sql.gz | psql -U postgres aerospace_erp

# 2. Restore files
tar -xzf /home/aerospace/backups/files/files_20260917.tar.gz -C /home/aerospace/AERO/

# 3. Restart services
cd /home/aerospace/AERO && pm2 restart all
```

### Point-in-Time Recovery (PostgreSQL)

```bash
# Enable WAL archiving in postgresql.conf
wal_level = replica
archive_mode = on
archive_command = 'cp %p /opt/backups/wal/%f'

# Recovery
pg_resetwal -f /var/lib/postgresql/data
# Then restore from WAL files
```

---

## 12. Monitoring & Maintenance

### Health Check Endpoint

```bash
# Check all services
for port in 4001 4003 4004 4005 4006 4007 4008 4009 4010 4011 4012; do
  echo -n "Port $port: "
  curl -s http://localhost:$port/api/health | python3 -c "import sys,json; print(json.load(sys.stdin).get('status','unknown'))" 2>/dev/null || echo "DOWN"
done
```

### PM2 Monitoring

```bash
# Real-time monitoring
pm2 monit

# Logs
pm2 logs                    # All services
pm2 logs auth-service       # Specific service
pm2 logs --lines 100        # Last 100 lines

# Status
pm2 list                    # Process list
pm2 describe auth-service   # Detailed info
```

### Log Rotation

```bash
# Install logrotate
sudo apt-get install -y logrotate

# Create config
cat > /etc/logrotate.d/aerospace << 'EOF'
/home/aerospace/AERO/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    copytruncate
}
EOF
```

### System Monitoring Script

```bash
#!/bin/bash
# /opt/scripts/monitor.sh

echo "=== Aerospace ERP Health Check ==="
echo "Time: $(date)"
echo ""

# 1. Service status
echo "--- PM2 Services ---"
pm2 list --no-color | grep -E "online|stopped|errored"

# 2. Database connections
echo ""
echo "--- Database Connections ---"
psql -U postgres -d aerospace_erp -c "SELECT count(*) as connections FROM pg_stat_activity;" 2>/dev/null

# 3. Disk usage
echo ""
echo "--- Disk Usage ---"
df -h / | tail -1

# 4. Memory usage
echo ""
echo "--- Memory Usage ---"
free -h | head -2

# 5. Redis status
echo ""
echo "--- Redis ---"
redis-cli ping 2>/dev/null || echo "Redis DOWN"
```

```bash
# Run every 5 minutes
crontab -e
*/5 * * * * /opt/scripts/monitor.sh >> /var/log/aerospace-monitor.log 2>&1
```

---

## 13. Troubleshooting

### Common Issues and Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| `max_locks_per_transaction` error | Too many services starting simultaneously | Increase to 256 in postgresql.conf |
| `503 Service Unavailable` | Service not started | `pm2 restart <service-name>` |
| `ECONNREFUSED` | Database/Redis not running | `sudo systemctl start postgresql redis-server` |
| `JWT verification failed` | Secret mismatch | Regenerate JWT_SECRET, update .env |
| `ENOENT` on uploads | Directory not created | `mkdir -p /home/aerospace/AERO/uploads` |
| Frontend can't reach API | CORS or proxy issue | Check NEXT_PUBLIC_API_URL in .env.local |
| `ETIMEOUT` on login | Auth service slow | Check `pm2 logs auth-service` |
| Build fails (SWC) | Corrupted node_modules | `rm -rf node_modules .next && npm install` |

### Service Restart Order

```bash
# Always restart in this order:
pm2 restart redis-server    # 1. Cache first
pm2 restart auth-service    # 2. Auth second
pm2 restart gateway         # 3. Gateway third
pm2 restart all             # 4. Then all others
```

### Database Lock Issue Fix

```bash
# If services can't start due to locks
pm2 delete all
sleep 10
bash start-services.sh
```

### Log Locations

```bash
# PM2 logs
~/.pm2/logs/

# Application logs
/home/aerospace/AERO/logs/

# PostgreSQL logs
/var/log/postgresql/

# Nginx logs
/var/log/nginx/
```

---

## 14. Client Handover Checklist

### Pre-Deployment

- [ ] Server provisioned (minimum 4 GB RAM, 2 cores)
- [ ] OS installed (Ubuntu 22.04 LTS recommended)
- [ ] Static IP assigned
- [ ] Domain name configured (if applicable)
- [ ] Firewall rules applied (ports 22, 80, 443)
- [ ] SSH access configured

### Software Installation

- [ ] Node.js 18+ installed
- [ ] PostgreSQL 14+ installed and configured
- [ ] Redis installed and configured
- [ ] PM2 installed globally
- [ ] Nginx installed (if using reverse proxy)
- [ ] Git installed

### Database Setup

- [ ] Database `aerospace_erp` created
- [ ] PostgreSQL `max_locks_per_transaction` increased to 256
- [ ] Database user created with proper permissions
- [ ] Schema migrated on empty DB (`npm run migrate` from `backend/`)
- [ ] Migration status clean (`npm run migrate:status` → all `pending (0)`)
- [ ] Database backups configured (daily)

### Backend Deployment

- [ ] Repository cloned
- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file configured with secure secrets
- [ ] Schema migrated (`npm run migrate`) — run BEFORE seeding
- [ ] Initial data seeded (`npm run seed:initial`, then `npm run seed:permissions`)
- [ ] All 12 services running (`pm2 list`)
- [ ] Auto-restart configured (`pm2 save && pm2 startup`)

### Frontend Deployment

- [ ] Repository cloned
- [ ] Dependencies installed
- [ ] `.env.local` configured with API URL
- [ ] Production build completed (`npm run build`)
- [ ] Frontend running on PM2
- [ ] Nginx configured (if applicable)
- [ ] SSL certificate installed (if applicable)

### Security

- [ ] Default admin password changed
- [ ] `.env` file permissions restricted (600)
- [ ] Firewall configured
- [ ] SSH key-based authentication enabled
- [ ] Unnecessary ports closed

### Testing

- [ ] Login as admin works
- [ ] All modules accessible
- [ ] File upload/download works
- [ ] Reports generate correctly
- [ ] RBAC permissions working
- [ ] All CRUD operations functional

### Documentation Provided

- [ ] hosting.md (this document)
- [ ] Default credentials shared securely
- [ ] Backup/restore procedures documented
- [ ] Emergency contact information provided
- [ ] Training materials provided

### Handover Credentials

| Item | Value | Notes |
|------|-------|-------|
| Admin Email | sanjay.m@jurysoft.com | Change after handover |
| Admin Password | SuperAdmin@123 | Change immediately |
| Database Password | (from .env) | Keep secure |
| JWT Secret | (from .env) | Keep secure |
| Encryption Key | (from .env) | Keep secure |

---

## 15. Database Migrations & Seeders

How the database gets **built** (migrations) and **populated** (seeders).
One fixed order — everything below follows from it.

### The flow

```
┌──────────────────┐   ┌──────────────────┐   ┌──────────────────┐   ┌──────────────────┐
│      MODELS      │   │    MIGRATIONS    │   │   sync (alter)   │   │     SEEDERS      │
│ src/models/*.js  │──▶│ migrations/*.js  │──▶│  every server.js │──▶│    seed-*.js     │
│ application code │   │  schema = truth  │   │    safety net    │   │   initial data   │
└──────────────────┘   └──────────────────┘   └──────────────────┘   └──────────────────┘
```

**In words:**

1. **Model** (`src/models/*.js`) — declares the tables and columns your code
   reads/writes. Never edited just to run a migration.
2. **Migration** (`migrations/*.js`) — creates them in the database.
   **Source of truth for the schema.** Standard sequelize-cli format
   (`up(queryInterface, Sequelize)` + `queryInterface.createTable`) — exactly
   the examples in the [official Sequelize docs](https://sequelize.org/docs/v6/other-topics/migrations/).
   The runner is umzug (the engine sequelize-cli itself wraps). Applied once,
   recorded, never re-run.
3. **Sync** — `sequelize.sync({ alter: true })` in every `server.js`, runs right
   after migrations on every boot: a safety net that catches drift. Migrations
   stay authoritative (project convention — never remove the sync call).
4. **Seeder** (`src/utils/seed-*.js`) — inserts the initial rows. Runs **last,
   only after the schema exists**.

**Boot order (every service):**
`connect → run pending migrations → sync({ alter: true })`

**Fresh install / deploy order:**
`npm run migrate → seeders → start services`

### Where files live

```
apps/material-service/
  src/models/
    PurchaseOrder.js          ← the model (source of truth, never touched for migrations)
    PurchaseOrderLine.js
  migrations/
    20261009000100_create_customers.js          ← one clean file per table
    20261009000200_create_suppliers.js             (createTable exactly like the
    ...                                            docs' examples)
    20261009010000_add_performance_indexes.js   ← extra one-time index files
    20261009010001_add_uq_mr_component.js
```

Every `create_<table>` file is generated **from the models** (`npm run migrate:baseline`)
and carries a `GENERATED FROM MODELS` header — never edit them; change the model and
regenerate. New changes are always NEW files (see "Adding a schema change" below).

### The ORM flow — how adding a column works

Exactly how Sequelize ORM migrations are meant to work — **two edits, one command**:

```
┌──────────────────────────────────────────────────────────────────────────┐
│ 1. MODEL       apps/<service>/src/models/Part.js                         │
│      foo: { type: DataTypes.TEXT, allowNull: true }                      │
│    → tells your Node code the field exists                               │
│                                                                          │
│ 2. MIGRATION   apps/<service>/migrations/20261015103000_add-foo.js       │
│      up:   queryInterface.addColumn('parts', 'foo',                      │
│            { type: Sequelize.TEXT })                                     │
│      down: queryInterface.removeColumn('parts', 'foo')                   │
│    → tells the DATABASE to actually create/remove the column             │
│                                                                          │
│ 3. RUN         npm run migrate -- <service>   (or restart the service)   │
│    → migration executes ONCE → column exists → recorded in               │
│      migrations_meta_<service> so it never runs twice                    │
└──────────────────────────────────────────────────────────────────────────┘

MODEL = what the application sees.   MIGRATION = what the database gets.
Both must describe the same thing.   sync({ alter: true }) is a safety net
that runs afterwards; the migration is the source of truth.
```

New to this? Run **`npm run migrate:new -- <service> <name>`** — it creates the
migration file for you (template + all recipes inside); add `--table <t> --column <c>`
and the `addColumn` code is pre-written too.

### How it works

- Migrations live in `backend/apps/<service>/migrations/` — each is a `*.js` file
  with the standard signature `async up(queryInterface, Sequelize)` /
  `async down(queryInterface, Sequelize)` (only `*.js` files are discovered)
- **One `create_<table>.js` per table** (110 across 11 services) — generated from
  the models, in foreign-key dependency order (parents get earlier timestamps),
  each with an existence guard so it no-ops on the already-existing production DB
- Each service tracks executed migrations in its own table
  `migrations_meta_<service>` (e.g. `migrations_meta_quality_service`) — all
  services share one database, so per-service tables keep them independent
  (same idea as sequelize-cli's `SequelizeMeta` table, just per service)
- Emergency kill switch: `MIGRATIONS_ENABLED=false` in `.env` skips the runner
  (sync still runs, as before)

### File counts (as generated)

| Service | `create_<table>` files | Extra files |
|---------|------------------------|-------------|
| auth-service | 10 | `add_performance_indexes` (7 idx) |
| file-service | 1 | — |
| material-service | 23 | `add_performance_indexes` (21 idx), `add_uq_mr_component` |
| sales-service | 8 | `add_performance_indexes` (3 idx) |
| engineering-service | 7 | `add_performance_indexes` (6 idx) |
| production-service | 7 | `add_performance_indexes` (9 idx) |
| maintenance-service | 4 | `add_performance_indexes` (7 idx) |
| quality-service | 27 | `add_performance_indexes` (25 idx) |
| settings-service | 9 | — |
| training-service | 9 | — |
| notification-service | 5 | — |

The `create_*` files also contain everything sync alone would not fully describe:
model-declared indexes, the `belongsToMany` composite uniques
(`role_permissions`, `user_permissions`), enum types, and `security_audit`
(defined outside `models/` — see the generator's header). The
`add_performance_indexes` files capture production-only indexes so fresh
installs get the same query plans.

### Commands

**Run for ALL services at once / for ONE particular service:**

```bash
cd backend

npm run migrate                      # ALL services — apply everything pending
npm run migrate -- material-service  # ONE service only
npm run migrate:status               # Show executed/pending for all services

# CREATE a new migration file (sequelize-cli's migration:generate equivalent)
npm run migrate:new -- material-service add-foo-column
#   → skeleton file (all recipes commented) with the service name as argument
npm run migrate:new -- material-service add-foo-column --table parts --column foo
#   → same, but the addColumn migration is pre-written for you
#     (review it, update the model, run npm run migrate)

# REGENERATE the create_<table> files from the models (rare — only when a model
# gained/renamed a table or index; never touches your own migrate:new files)
npm run migrate:baseline                     # all services
npm run migrate:baseline -- material-service # one service

npm run migrate -- all status        # Same as migrate:status, explicit form
npm run migrate -- all down          # Revert the last migration of each service
npm run migrate -- all baseline      # Mark pending as executed WITHOUT running them
                                     # (one-time adoption of a pre-migration DB)

# Run against a different database (rehearsal / testing)
DB_NAME=aerospace_erp_migtest npm run migrate

# Emergency: skip migrations entirely
MIGRATIONS_ENABLED=false npm run migrate
```

### Seeders

Initial data lives in seeders. **Always run them after `npm run migrate`** —
never before. All three are idempotent (safe to run again and again):

| Order | Command | What it creates |
|-------|---------|-----------------|
| 1 | `npm run seed:initial` | Departments, roles, base permissions, admin + demo users (super-admin `sanjay.m@jurysoft.com`) |
| 2 | `npm run seed:permissions` | Full CRUD permission catalog for every module, linked to roles |
| 3 | `npm run seed:demo` | Quality demo data — 5 instruments + calibration plans (optional, dev/test only) |

> **Warning — `npm run seed:auth` is a destructive legacy one-shot seeder.**
> It runs `sync({ force: true })`, which **drops and rebuilds every auth table**
> (users, roles, permissions, sessions…) and wipes existing data. Only ever use
> it on an empty database; otherwise use `seed:initial` + `seed:permissions`.

### Fresh installation (new server / new database)

Exact order for bringing up a brand-new environment — **migrate first, seed second**:

```bash
# 1. Create the empty database
psql -U postgres -c "CREATE DATABASE aerospace_erp"

# 2. Install backend dependencies and configure .env
cd backend
npm install
# edit .env: DB_HOST/DB_NAME/DB_USER/DB_PASSWORD, JWT_SECRET, encryption keys

# 3. Run migrations — creates the complete schema for all 11 services
npm run migrate

# 4. Seed initial data (ONLY after migrations succeed)
npm run seed:initial        # admin user, roles, permissions
npm run seed:permissions    # permission catalog
npm run seed:demo           # quality demo data (optional — dev only)

# 5. Verify — every service must show pending (0)
npm run migrate:status

# 6. Start services
npx pm2 start ecosystem.config.js --env production && pm2 save

# 7. Health check
curl http://localhost:4001/api/health
```

> **Note:** If step 3 is skipped, services will still run pending migrations
> automatically at boot (before sync) — but running `npm run migrate` explicitly
> first is cleaner: errors surface immediately, and seeding never races the schema.

### Adding a schema change (developer convention)

There is a **fully commented template** for this — copy it, don't start from scratch:

```
backend/scripts/migration-template.js
```

It contains ready-made, commented recipes for the 7 most common changes
(add column, add index, drop column, rename column, change type, enum value,
backfill data) plus a step-by-step header a newcomer can follow.

**Steps:**

1. Generate the migration file with one command
   (sequelize-cli's `migration:generate` equivalent — no need to copy anything):

   ```bash
   # ready-made addColumn migration (recommended):
   npm run migrate:new -- material-service add-foo-column --table parts --column foo

   # or a plain skeleton with all recipes commented:
   npm run migrate:new -- material-service add-foo-column
   ```

   The file is created at
   `backend/apps/material-service/migrations/<YYYYMMDDHHMMSS>_add-foo-column.js`
   (format: `YYYYMMDDHHMMSS_<what-it-does>.js`). With `--table/--column` the
   `addColumn` code is **already written for you** — just review it.

2. Open it, scroll to the recipe you need, **uncomment it**, edit the
   table/column names — use the **same type as in your model**:

   ```js
   /** @type {import('sequelize-cli').Migration} */
   module.exports = {
     async up(queryInterface, Sequelize) {
       // This column can be added like this (mirrors the model field 1:1):
       await queryInterface.addColumn('parts', 'foo', {
         type: Sequelize.TEXT,      // ⇔ model:  foo: { type: DataTypes.TEXT }
         allowNull: true,
       })
     },
     async down(queryInterface, Sequelize) {
       await queryInterface.removeColumn('parts', 'foo')
     },
   }
   ```

3. Update the Sequelize model to match the change (`foo: { type: DataTypes.TEXT, allowNull: true }`)
4. Apply it: `npm run migrate -- material-service` (or just restart the service)
5. Verify: `npm run migrate:status` — your file should now be `executed`
6. Commit the migration file **together with** the model change

Rules:

- Migrations are **append-only** — never edit a migration that has already been applied
  (wrong change? add a NEW migration that fixes it)
- `up` must run exactly once and be safe; `down` must mirror it
- Keep `sequelize.sync({ alter: true })` in every `server.js` (project convention) —
  migrations are the source of truth for intentional changes; sync catches drift
- Declare unique constraints as **named `indexes: [...]` entries in the model** —
  never attribute-level `unique: true`. Attribute-level uniques cannot be matched
  by name during alter-sync, so sync re-adds a duplicate constraint on every boot
  (attribute-level uniques are how the ~17k `*_key<N>` cruft accumulated —
  dropped 2026-10-09, see First-run notes below)
- The `*_create_<table>.js` files are **auto-generated from the models — never edit
  them** (their headers say so too). Model changed a table's shape? Update the model,
  then `npm run migrate:baseline -- <service>` and ship both together
- `npm run migrate:status` after a deploy should show `pending (0)` for every service

### First-run / deploy behavior

| Scenario | What happens |
|----------|--------------|
| Existing database (this project today) | Each `create_*` file checks `to_regclass` → table exists → no-op, recorded as executed (zero DDL) |
| Brand-new empty database | `create_*` files build the full schema in FK order, then sync takes over |
| Migration fails at boot | Service logs the error and does not start — fix and restart |
| Need to bypass migrations | Set `MIGRATIONS_ENABLED=false`, restart the service |

Verified on 2026-10-09: a migrations-only fresh DB is **schema-identical to live**
(110/110 tables, all enums and FKs exact, 0 fresh-only constraints/indexes — the
only column difference is one cosmetic legacy default). The ~17k duplicate
`*_key<N>` unique indexes accumulated over years of `sync({ alter: true })` were
**dropped on 2026-10-09** (17,130 removed by
`backend/scripts/cleanup-duplicate-constraints.sql`, unique coverage verified
unchanged — see `AUDIT.md`). Remaining cosmetic live-only leftovers: 1 cross-name
duplicate `_key` unique, a legacy `gen_random_uuid()` default on
`quality_plan_lines.id`, and `security_audit.deleted_at` (model is not paranoid).

---

## 16. Quick Reference Commands

```bash
# === SERVICE MANAGEMENT ===
pm2 list                          # List all services
pm2 restart all                   # Restart all services
pm2 restart auth-service          # Restart specific service
pm2 logs auth-service             # View service logs
pm2 stop all                      # Stop all services
pm2 delete all                    # Delete all services

# === DATABASE ===
psql -U postgres -d aerospace_erp # Connect to database
pg_dump -U postgres aerospace_erp > backup.sql  # Backup
psql -U postgres -d aerospace_erp < backup.sql  # Restore (plain-text dump)
npm run migrate                    # Apply pending migrations (all services)
npm run migrate:status             # Migration status (executed/pending)
npm run migrate -- <service>       # Apply migrations for one service
npm run migrate:new -- <service> <name> --table <t> --column <c>  # New addColumn migration
npm run migrate:baseline -- <service>  # Regenerate create_* files from models

# === SEEDERS (always AFTER npm run migrate) ===
npm run seed:initial        # Departments, roles, users (idempotent)
npm run seed:permissions    # Permission catalog (idempotent)
npm run seed:demo           # Quality demo data (optional, dev only)
# NEVER on a database with data: npm run seed:auth  (force-drops auth tables)

# === MONITORING ===
curl http://localhost:4001/api/health  # Health check
redis-cli ping                         # Redis check
sudo systemctl status postgresql       # PostgreSQL status

# === MAINTENANCE ===
bash start-services.sh           # Staggered restart
pm2 save && pm2 startup         # Save and auto-start
```

---

## Contact & Support

| Role | Contact |
|------|---------|
| Development Team | JurySoft Solutions |
| Technical Support | support@jurysoft.com |
| Emergency | +91-XXXXXXXXXX |

---

**Document Version:** 2.0
**Last Updated:** September 2026
**Classification:** Client Confidential
