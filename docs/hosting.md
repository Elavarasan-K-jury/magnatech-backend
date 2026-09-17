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

---

## 1. System Overview

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT BROWSER                            │
│              http://client-domain.com:3000                   │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTPS
┌─────────────────────────▼───────────────────────────────────┐
│                    NGINX (Reverse Proxy)                     │
│              SSL termination + Load balancing                │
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
│  │   ┌─────────────────┐    │  │
│  │   │ Aerospace ERP   │    │  │
│  │   │ (12 Services)   │    │  │
│  │   └─────────────────┘    │  │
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

### Step 3: Seed Initial Data

```bash
# Full seed (departments, roles, permissions, users)
npm run seed:auth

# Verify
psql -U postgres -d aerospace_erp -c "SELECT count(*) FROM permissions;"
# Should return 200+
```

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
- [ ] Database backups configured (daily)

### Backend Deployment

- [ ] Repository cloned
- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file configured with secure secrets
- [ ] Initial data seeded (`npm run seed:auth`)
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

## Quick Reference Commands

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
pg_restore -U postgres aerospace_erp < backup.sql  # Restore

# === MONITORING ===
curl http://localhost:4001/api/health  # Health check
redis-cli ping                         # Redis check
sudo systemctl status postgresql       # PostgreSQL status

# === MAINTENANCE ===
npm run seed:auth                 # Reseed permissions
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
