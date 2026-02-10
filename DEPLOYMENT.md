# AL-HYDERA POS - Deployment Guide

## Overview
This guide provides step-by-step instructions for deploying the AL-HYDERA POS system on a VPS (69.164.245.167).

## Prerequisites
- Docker Engine 20.10+ installed
- Docker Compose v2.0+ installed
- SSH access to the VPS
- Minimum 2GB RAM available
- Minimum 10GB disk space

## Quick Deployment

### 1. Connect to VPS
```bash
ssh root@69.164.245.167
```

### 2. Create Deployment Directory
```bash
mkdir -p /var/www/al-hydera-pos
cd /var/www/al-hydera-pos
```

### 3. Upload Application Files
Upload the entire project to the VPS. You can use:
```bash
# Using scp
scp -r /path/to/online-mart root@69.164.245.167:/var/www/al-hydera-pos/
```

Or use Git:
```bash
git clone <your-repo-url> /var/www/al-hydera-pos
cd /var/www/al-hydera-pos
```

### 4. Configure Environment
```bash
# Copy production environment template
cp .env.production .env

# Edit and customize
nano .env
```

**IMPORTANT**: Update these values in `.env`:
- `POSTGRES_PASSWORD` - Strong password for PostgreSQL
- `REDIS_PASSWORD` - Strong password for Redis
- `JWT_SECRET` - Long random string for JWT signing
- `JWT_REFRESH_SECRET` - Long random string for refresh tokens
- `CORS_ORIGIN` - Your domain or VPS IP

### 5. Deploy with Docker Compose
```bash
# Build and start all services
docker compose -f docker-compose.prod.yml up -d --build

# Check status
docker compose -f docker-compose.prod.yml ps

# View logs
docker compose -f docker-compose.prod.yml logs -f
```

## Services Overview

| Service | Port | Description |
|---------|------|-------------|
| PostgreSQL | 5432 | Database |
| Redis | 6379 | Cache & Sessions |
| Backend API | 3000 | NestJS API |
| Frontend | 80 (via Nginx) | React SPA |
| Nginx | 80, 443 | Reverse Proxy |

## Access Points

| Endpoint | Description |
|----------|-------------|
| http://69.164.245.167 | Application Frontend |
| http://69.164.245.167/api/v1 | API Endpoints |
| http://69.164.245.167/api/docs | Swagger Documentation |
| http://69.164.245.167/health | Health Check |

## Default Credentials
- **Username**: admin
- **Password**: admin123

**⚠️ Change the default password immediately after first login!**

## Management Commands

### Start Services
```bash
docker compose -f docker-compose.prod.yml up -d
```

### Stop Services
```bash
docker compose -f docker-compose.prod.yml down
```

### Restart Services
```bash
docker compose -f docker-compose.prod.yml restart
```

### View Logs
```bash
# All services
docker compose -f docker-compose.prod.yml logs -f

# Specific service
docker compose -f docker-compose.prod.yml logs -f backend
```

### Update Application
```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
docker compose -f docker-compose.prod.yml up -d --build
```

### Database Backup
```bash
# Create backup
docker exec al-hydera-postgres pg_dump -U postgres al_hydera_pos > backup_$(date +%Y%m%d).sql

# Restore backup
docker exec -i al-hydera-postgres psql -U postgres al_hydera_pos < backup_file.sql
```

### Monitor Resources
```bash
# Container stats
docker stats

# Resource usage
docker system df
```

## SSL/HTTPS Configuration

### Using Let's Encrypt (Free)
```bash
# Install certbot
apt install certbot python3-certbot-nginx

# Obtain certificate
certbot --nginx -d yourdomain.com

# Auto-renewal
certbot renew --dry-run
```

### Manual SSL Setup
1. Place SSL certificates in `nginx/ssl/`
2. Update `nginx/nginx.conf` to include SSL configuration

## Firewall Configuration
```bash
# Allow required ports
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp

# Enable firewall
ufw enable
```

## Troubleshooting

### Check Container Health
```bash
docker compose -f docker-compose.prod.yml ps
```

### View Backend Logs
```bash
docker logs al-hydera-backend -f
```

### Database Connection Issues
```bash
# Test database connection
docker exec -it al-hydera-postgres psql -U postgres -c "\l"

# Check database logs
docker logs al-hydera-postgres
```

### Reset Database
```bash
docker compose -f docker-compose.prod.yml down -v
docker volume rm al-hydera-pos_postgres_data
docker compose -f docker-compose.prod.yml up -d
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Nginx                                │
│                    (Port 80/443)                            │
└─────────────────────────┬───────────────────────────────────┘
                          │
          ┌───────────────┴───────────────┐
          │                               │
          ▼                               ▼
┌─────────────────┐             ┌─────────────────┐
│   Frontend      │             │    Backend      │
│   (Nginx)       │             │    (NestJS)     │
│   Port 80       │◄───────────►│   Port 3000     │
└─────────────────┘             └────────┬────────┘
                                          │
                          ┌───────────────┴───────────────┐
                          │                               │
                          ▼                               ▼
                ┌─────────────────┐             ┌─────────────────┐
                │   PostgreSQL    │             │      Redis      │
                │   Port 5432     │             │    Port 6379    │
                └─────────────────┘             └─────────────────┘
```

## Support
For issues or questions, contact:
- **Email**: admin@alhydera.com
- **Documentation**: http://69.164.245.167/api/docs
