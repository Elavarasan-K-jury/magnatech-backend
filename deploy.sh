#!/bin/bash
# ============================================================
# PRODUCTION DEPLOYMENT SCRIPT
# Run this on the production server
# ============================================================

set -e

echo "========================================="
echo "  Aerospace ERP — Production Deploy"
echo "========================================="

# ──── STEP 1: Install Docker (if not present) ────
echo ""
echo "[1/6] Checking Docker..."
if ! command -v docker &> /dev/null; then
  echo "  Installing Docker..."
  curl -fsSL https://get.docker.com | sh
  sudo usermod -aG docker $USER
  echo "  Docker installed. You may need to log out and back in."
else
  echo "  Docker OK: $(docker --version)"
fi

if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
  echo "  Installing Docker Compose..."
  sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
  sudo chmod +x /usr/local/bin/docker-compose
fi

# ──── STEP 2: Start Kafka ────
echo ""
echo "[2/6] Starting Kafka stack..."
cd /root/AERO/backend
docker compose -f docker-compose.kafka.yml up -d
echo "  Waiting for Kafka to be ready..."
sleep 15

# Verify Kafka is running
if docker ps | grep -q aerospace-kafka; then
  echo "  Kafka is running ✅"
else
  echo "  ⚠️ Kafka failed to start. Check: docker compose -f docker-compose.kafka.yml logs"
fi

# ──── STEP 3: Clean duplicate indexes ────
echo ""
echo "[3/6] Cleaning database indexes..."
psql -U postgres -d aerospace_erp -c "
DO \$\$
DECLARE r RECORD; keep_name TEXT;
BEGIN
  FOR r IN
    SELECT indexname, tablename FROM pg_indexes
    WHERE schemaname='public' AND indexname ~ '_key\d+\$' AND indexname NOT LIKE '%_pkey'
    ORDER BY tablename, indexname
  LOOP
    keep_name := regexp_replace(r.indexname, '(_key)\d+\$', '\1');
    IF r.indexname != keep_name THEN
      EXECUTE 'ALTER TABLE ' || r.tablename || ' DROP CONSTRAINT IF EXISTS ' || r.indexname;
    END IF;
  END LOOP;
END \$\$;
" 2>&1 && echo "  Indexes cleaned ✅" || echo "  ⚠️ Index cleanup skipped (may already be clean)"

# ──── STEP 4: Pull latest code ────
echo ""
echo "[4/6] Pulling latest code..."
cd /root/AERO/backend
git pull origin main 2>/dev/null || git pull 2>/dev/null || echo "  ⚠️ Git pull failed — using existing code"

# ──── STEP 5: Install dependencies ────
echo ""
echo "[5/6] Installing dependencies..."
npm install --production 2>&1 | tail -3

# ──── STEP 6: Restart services ────
echo ""
echo "[6/6] Restarting services..."
if command -v pm2 &> /dev/null; then
  pm2 restart all 2>/dev/null || pm2 start ecosystem.config.js 2>/dev/null || echo "  ⚠️ PM2 restart failed"
  sleep 5
  pm2 logs --lines 3 --nostream
elif command -v systemctl &> /dev/null; then
  sudo systemctl restart aerospace-* 2>/dev/null || echo "  ⚠️ Systemctl restart failed"
else
  echo "  ⚠️ No process manager found. Restart services manually."
fi

# ──── VERIFY ────
echo ""
echo "========================================="
echo "  Verification"
echo "========================================="

# Check services
for port in 4000 4001 4003 4004 4005 4006 4007 4008 4009 4010 4011 4012; do
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 3 http://localhost:$port/ 2>/dev/null || echo "000")
  if [ "$code" = "000" ]; then
    echo "  Port $port: ❌ DOWN"
  else
    echo "  Port $port: ✅ UP"
  fi
done

# Check Kafka
if docker ps | grep -q aerospace-kafka; then
  echo "  Kafka: ✅ RUNNING"
else
  echo "  Kafka: ❌ NOT RUNNING"
fi

echo ""
echo "========================================="
echo "  Deploy complete!"
echo "========================================="
