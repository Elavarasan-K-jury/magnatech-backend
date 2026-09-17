# Aerospace ERP — Complete Setup Guide

## Prerequisites

| Software | Version | Purpose |
|----------|---------|---------|
| Node.js | ≥ 18.x | Runtime |
| PostgreSQL | ≥ 14.x | Database |
| Redis | ≥ 6.x | Caching / sessions |
| PM2 | latest | Process manager |
| Git | latest | Version control |

Optional (for real-time features):
- Kafka (≥ 3.x) — for notifications

---

## 1. Clone Repositories

```bash
# Backend
git clone https://github.com/SanjayJury/aerospace_backend.git
cd aerospace_backend
npm install

# Frontend (new terminal)
git clone https://github.com/SanjayJury/aerospace_frontend.git
cd aerospace_frontend
npm install
```

---

## 2. Database Setup

```bash
# Create database
psql -U postgres -c "CREATE DATABASE aerospace_erp;"

# Verify
psql -U postgres -d aerospace_erp -c "SELECT 1;"
```

Tables are auto-created by Sequelize (`sync({ alter: true })`) on first service start.

---

## 3. Backend Environment Variables

Create `backend/.env`:

```env
# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=aerospace_erp
DB_USER=postgres
DB_PASSWORD=postgres

# Gateway
GATEWAY_PORT=4000

# Auth Service
AUTH_SERVICE_PORT=4001

# File Service
FILE_SERVICE_PORT=4003

# Material Service
MATERIAL_SERVICE_PORT=4004

# Sales Service
SALES_SERVICE_PORT=4005

# Engineering Service
ENGINEERING_SERVICE_PORT=4006

# Production Service
PRODUCTION_SERVICE_PORT=4007

# Maintenance Service
MAINTENANCE_SERVICE_PORT=4008

# Quality Service
QUALITY_SERVICE_PORT=4009

# Settings Service
SETTINGS_SERVICE_PORT=4010

# Training Service
TRAINING_SERVICE_PORT=4011

# Notification Service
NOTIFICATION_SERVICE_PORT=4012

# JWT
JWT_SECRET=your-production-secret-here
JWT_ACCESS_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d

# Redis
REDIS_URL=redis://localhost:6379

# Kafka (optional, for notifications)
KAFKA_BROKER=localhost:9092
KAFKA_CLIENT_ID=aerospace-erp

# Node
NODE_ENV=development

# Internal service-to-service
INTERNAL_API_KEY=erp-internal-dev-key

# AES-256-GCM Encryption (generate fresh for production)
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY=4232363170a26f9cd63c1d70d7c5297bb3895592bde096d149249d7b059902df
```

---

## 4. Frontend Environment Variables

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

For production build (live server), change `localhost` to your server IP/domain.

---

## 5. Start Backend Services

### Option A: Staggered Start (Recommended)

```bash
cd backend
bash start-services.sh
```

This starts all 12 services sequentially with 3s delays to avoid PostgreSQL lock contention.

### Option B: PM2 Direct

```bash
cd backend
npx pm2 delete all 2>/dev/null
npx pm2 start ecosystem.config.js
npx pm2 save
```

### Verify Services

```bash
npx pm2 list
```

Expected: 12 services all `online`.

| Service | Port | URL |
|---------|------|-----|
| gateway | 4000 | http://localhost:4000 |
| auth-service | 4001 | http://localhost:4001 |
| file-service | 4003 | http://localhost:4003 |
| material-service | 4004 | http://localhost:4004 |
| sales-service | 4005 | http://localhost:4005 |
| engineering-service | 4006 | http://localhost:4006 |
| production-service | 4007 | http://localhost:4007 |
| maintenance-service | 4008 | http://localhost:4008 |
| quality-service | 4009 | http://localhost:4009 |
| settings-service | 4010 | http://localhost:4010 |
| training-service | 4011 | http://localhost:4011 |
| notification-service | 4012 | http://localhost:4012 |

---

## 6. Seed Initial Data

All seed commands run from `backend/` directory.

### Seed Everything (Fresh Install)

```bash
cd backend
npm run seed:auth
```

Creates:
- 6 departments
- 6 roles (System Admin, QA Inspector, Procurement Officer, etc.)
- 200+ CRUD permissions across all modules
- Default role-permission mappings
- Admin user: `sanjay.m@jurysoft.com` / `SuperAdmin@123`
- Sample users (alice, bob, carol, dave, eve)

### Seed Commands Reference

| Command | What it does |
|---------|-------------|
| `npm run seed:auth` | Full seed — departments, roles, permissions, users |
| `npm run seed:permissions` | CRUD permissions only (idempotent, safe to re-run) |
| `npm run seed:initial` | Initial data seed |
| `npm run seed:demo` | Demo data for Quality module |

### Seed Permissions Only

If roles/users already exist and you just need CRUD permissions:

```bash
cd backend
npm run seed:permissions
```

Idempotent — safe to run multiple times. Uses `findOrCreate`.

### Seed Demo Data (Quality module)

```bash
cd backend
npm run seed:demo
```

---

## 7. Start Frontend

### Development

```bash
cd frontend
npm run dev
```

Opens at http://localhost:3000

### Production Build

```bash
cd frontend
npm run build
npm run start
```

---

## 8. Verify Installation

### Test Login

```bash
curl -X POST http://localhost:4001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"sanjay.m@jurysoft.com","password":"SuperAdmin@123"}'
```

Expected: Returns `accessToken` in `data` field.

### Test Gateway

```bash
# Get token from login, then:
TOKEN="your-token-here"

curl http://localhost:4000/api/v1/sales/customers \
  -H "Authorization: Bearer $TOKEN"
```

### Test RBAC

```bash
# Check permissions
curl http://localhost:4001/api/permissions \
  -H "Authorization: Bearer $TOKEN"
```

Expected: 200+ permissions listed.

---

## 9. Default Credentials

| User | Email | Password | Role |
|------|-------|----------|------|
| Admin | sanjay.m@jurysoft.com | SuperAdmin@123 | System Admin |

New users created without a password default to: `Temp@123456`

---

## 10. Production Deployment (Live Server)

### Server Requirements

- Ubuntu 20.04+ / CentOS 8+ / Amazon Linux 2
- 4GB+ RAM recommended
- Node.js 18+ installed
- PostgreSQL 14+ installed and running
- Redis installed and running
- PM2 installed globally: `npm install -g pm2`

### Steps

```bash
# 1. Clone repos
git clone https://github.com/SanjayJury/aerospace_backend.git
git clone https://github.com/SanjayJury/aerospace_frontend.git

# 2. Install dependencies
cd aerospace_backend && npm install
cd ../aerospace_frontend && npm install

# 3. Create backend .env (copy from Section 3, update secrets)
# 4. Create frontend .env.local (update API URL to server IP)

# 5. Create database
psql -U postgres -c "CREATE DATABASE aerospace_erp;"

# 6. Seed data
cd ../aerospace_backend
npm run seed:auth

# 7. Start backend
bash start-services.sh

# 8. Build and start frontend
cd ../aerospace_frontend
npm run build
pm2 start npm --name "frontend" -- start -- -p 3000
pm2 save

# 9. Set PM2 to start on reboot
pm2 startup
```

### Update .env for Production

Change these for live server:

```env
DB_HOST=localhost          # Keep if DB is on same server
JWT_SECRET=<generate-new>  # node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
INTERNAL_API_KEY=<generate-new>
ENCRYPTION_KEY=<generate-new>
NODE_ENV=production
```

### Update Frontend .env.local for Production

```env
NEXT_PUBLIC_API_URL=http://YOUR_SERVER_IP:4000/api/v1
```

---

## 11. Useful Commands

```bash
# Check service status
npx pm2 list

# View logs
npx pm2 logs auth-service
npx pm2 logs material-service

# Restart a service
npx pm2 restart auth-service

# Restart all
npx pm2 restart all

# Stop all
npx pm2 stop all

# Delete all
npx pm2 delete all

# Save current process list
npx pm2 save

# Restore saved process list
npx pm2 resurrect

# Check database
psql -U postgres -h localhost -d aerospace_erp -c "SELECT count(*) FROM permissions;"

# Test API
curl http://localhost:4001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"sanjay.m@jurysoft.com","password":"SuperAdmin@123"}'
```

---

## 12. Troubleshooting

### PostgreSQL Lock Contention

If services fail to start with lock errors:

```bash
npx pm2 delete all
sleep 5
bash start-services.sh
```

### Port Already in Use

```bash
# Find process on port
lsof -i :4000
kill -9 <PID>
```

### Auth Service 503

Auth service is starting. Wait 5-10 seconds and retry.

### Frontend Build Error (SWC)

```bash
cd frontend
rm -rf node_modules .next
npm install
npm run build
```

### Database Connection Refused

```bash
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Start PostgreSQL
brew services start postgresql   # macOS
sudo systemctl start postgresql  # Linux
```

### Redis Connection Refused

```bash
# Check Redis is running
redis-cli ping

# Start Redis
brew services start redis   # macOS
sudo systemctl start redis  # Linux
```

---

## Architecture Overview

```
┌─────────────────────────────────────────────────┐
│                   Frontend                       │
│              Next.js (port 3000)                 │
│         http://localhost:3000                    │
└───────────────────┬─────────────────────────────┘
                    │ REST API
┌───────────────────▼─────────────────────────────┐
│                 Gateway                          │
│            Express (port 4000)                   │
│       Routes → Microservices                     │
└──┬────┬────┬────┬────┬────┬────┬────┬────┬────┬─┘
   │    │    │    │    │    │    │    │    │    │
   ▼    ▼    ▼    ▼    ▼    ▼    ▼    ▼    ▼    ▼
 4001 4003 4004 4005 4006 4007 4008 4009 4010 4011
 Auth File Mat  Sale Eng  Prod Maint Qual Set  Train
                   4012
                  Notif

   ┌──────────────┐    ┌──────────┐
   │  PostgreSQL   │    │  Redis    │
   │  (port 5432)  │    │ (6379)   │
   └──────────────┘    └──────────┘
```

### RBAC Flow

```
Login → JWT (includes permissions[])
         ↓
Frontend → can('QUALITY_PLAN_CREATE') → show/hide UI
         ↓
Backend → requirePermission('QUALITY_PLAN_CREATE') → allow/deny API
         ↓
Cross-service → getUserPermissions(userId) → verify via auth-service
```
