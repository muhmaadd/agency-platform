# 🚀 دليل نشر المنصة - Production Deployment

## 📋 خطوات الإطلاق الحقيقي

---

## المرحلة 1: اختيار الاستضافة

### الخيار 1: VPS (الأفضل للأداء والتحكم)

| المزود | السعر/شهر | المواصفات |
|--------|-----------|-----------|
| **DigitalOcean** | $6-12 | 1GB RAM, 1 CPU |
| **Linode** | $5-10 | 1GB RAM, 1 CPU |
| **Hetzner** | €5-10 | 2GB RAM, 1 CPU |
| **AWS Lightsail** | $5-10 | 1GB RAM, 1 CPU |

**✅ المميزات:**
- تحكم كامل
- أداء عالي
- سعر معقول

**❌ العيوب:**
- تحتاج خبرة تقنية
- إدارة يدوية

---

### الخيار 2: Platform as a Service (الأسهل)

| المزود | السعر | المميزات |
|--------|-------|----------|
| **Railway.app** | $5-20 | نشر تلقائي، سهل جداً |
| **Render.com** | مجاني-15 | مجاني للبداية |
| **Fly.io** | $5-20 | توزيع عالمي |

**✅ المميزات:**
- سهل جداً
- نشر تلقائي من Git
- لا يحتاج إدارة خادم

**❌ العيوب:**
- أغلى قليلاً
- تحكم أقل

---

### الخيار 3: استضافة مشتركة (الأرخص)

| المزود | السعر/شهر |
|--------|-----------|
| **Hostinger** | $3-10 |
| **Bluehost** | $5-15 |
| **Namecheap** | $3-10 |

**✅ المميزات:**
- رخيص
- سهل للمبتدئين

**❌ العيوب:**
- أداء محدود
- تحكم أقل

---

## المرحلة 2: إعداد الخادم (VPS)

### 2.1 شراء الخادم

```bash
# مثال: DigitalOcean
1. ادخل على https://digitalocean.com
2. Create Droplet
3. اختر Ubuntu 22.04
4. اختر $6/month
5. أضف SSH Key
6. Create
```

### 2.2 الاتصال بالخادم

```bash
# من جهازك
ssh root@YOUR_SERVER_IP

# مثال
ssh root@159.65.123.45
```

### 2.3 تثبيت المتطلبات

```bash
# تحديث النظام
apt update && apt upgrade -y

# تثبيت Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# تثبيت PostgreSQL
apt install -y postgresql postgresql-contrib

# تثبيت Nginx
apt install -y nginx

# تثبيت Git
apt install -y git

# تثبيت PM2 (لإدارة العمليات)
npm install -g pm2
```

### 2.4 إعداد قاعدة البيانات

```bash
# دخول PostgreSQL
sudo -u postgres psql

# إنشاء مستخدم وقاعدة بيانات
CREATE DATABASE agency_platform;
CREATE USER agency_user WITH PASSWORD 'STRONG_PASSWORD_HERE';
GRANT ALL PRIVILEGES ON DATABASE agency_platform TO agency_user;
\q

# تطبيق المخطط
psql -U agency_user -d agency_platform -f /path/to/schema.sql
```

### 2.5 رفع المشروع

```bash
# إنشاء مجلد
mkdir -p /var/www/agency-platform
cd /var/www/agency-platform

# رفع الملفات (من جهازك)
# طريقة 1: Git
git clone https://github.com/YOUR_USERNAME/agency-platform.git .

# طريقة 2: SCP (من جهازك)
scp -r ~/agency-platform/* root@YOUR_SERVER_IP:/var/www/agency-platform/

# طريقة 3: SFTP
# استخدم FileZilla أو WinSCP
```

### 2.6 إعداد الـ Backend

```bash
cd /var/www/agency-platform/backend

# تثبيت المكاتب
npm install --production

# إنشاء ملف .env
nano .env
```

**محتوى .env للإنتاج:**

```env
# Server
PORT=5000
NODE_ENV=production

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=agency_platform
DB_USER=agency_user
DB_PASSWORD=STRONG_PASSWORD_HERE

# JWT (استخدم كلمة مرور قوية جداً!)
JWT_SECRET=your_super_secure_random_string_at_least_32_characters_long_12345!@#$%
JWT_EXPIRE=30d

# Frontend URL (غير للدومين الحقيقي)
FRONTEND_URL=https://yourdomain.com

# Email (اختياري - للإشعارات)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
```

### 2.7 إعداد الـ Frontend

```bash
cd /var/www/agency-platform/frontend

# تثبيت المكاتب
npm install

# بناء النسخة الإنتاجية
npm run build

# سيعمل في مجلد dist/
```

---

## المرحلة 3: إعداد Nginx

```bash
# إنشاء ملف إعداد Nginx
nano /etc/nginx/sites-available/agency-platform
```

**محتوى الملف:**

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Frontend
    location / {
        root /var/www/agency-platform/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static files caching
    location ~* \.(jpg|jpeg|png|gif|ico|css|js)$ {
        expires 1y;
        add_header Cache-Control "public, no-transform";
    }
}
```

**تفعيل الإعداد:**

```bash
# إنشاء symlink
ln -s /etc/nginx/sites-available/agency-platform /etc/nginx/sites-enabled/

# اختبار الإعداد
nginx -t

# إعادة تشغيل Nginx
systemctl restart nginx
```

---

## المرحلة 4: تشغيل الـ Backend مع PM2

```bash
cd /var/www/agency-platform/backend

# تشغيل مع PM2
pm2 start npm --name "agency-api" -- start

# حفظ configuration
pm2 save

# تشغيل PM2 عند البدء
pm2 startup
# انسخ الأمر الذي يظهر وشغله
```

**أوامر PM2 مفيدة:**

```bash
pm2 status          # عرض الحالة
pm2 logs            # عرض السجلات
pm2 restart all     # إعادة التشغيل
pm2 stop all        # إيقاف الكل
pm2 delete all      # حذف الكل
```

---

## المرحلة 5: إعداد SSL (HTTPS)

```bash
# تثبيت Certbot
apt install -y certbot python3-certbot-nginx

# الحصول على شهادة SSL
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# التجديد التلقائي
certbot renew --dry-run
```

**بعد تفعيل SSL، حدّث Nginx:**

```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    # SSL settings
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # ... باقي الإعدادات
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}
```

---

## المرحلة 6: النطاق (Domain)

### شراء نطاق

```
اسعار نطاقات .com:
- Namecheap: $10-12/سنة
- GoDaddy: $12-15/سنة
- Google Domains: $12/سنة
- Cloudflare: $9.15/سنة (الأرخص)
```

### ربط النطاق بالخادم

```
في لوحة تحكم النطاق، أضف:

A Record:
Host: @
Value: YOUR_SERVER_IP
TTL: Auto

CNAME:
Host: www
Value: yourdomain.com
TTL: Auto
```

**انتظر 24-48 ساعة للانتشار**

---

## المرحلة 7: التأمين

### 7.1 جدار الحماية

```bash
# تفعيل UFW
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
ufw status
```

### 7.2 تحديث تلقائي للأمان

```bash
apt install -y unattended-upgrades
dpkg-reconfigure --priority=low unattended-upgrades
```

### 7.3 حماية قاعدة البيانات

```bash
# في postgresql.conf
listen_addresses = 'localhost'

# في pg_hba.conf
local   all   all   md5
host    all   all   127.0.0.1/32   md5
```

### 7.4 متغيرات البيئة الآمنة

```bash
# لا ترفع .env أبداً لـ Git!
echo ".env" >> .gitignore

# استخدم قيم قوية لـ JWT_SECRET
openssl rand -base64 32
```

---

## المرحلة 8: النسخ الاحتياطي

### إعداد Backup تلقائي

```bash
# إنشاء سكريبت backup
nano /usr/local/bin/backup-agency.sh
```

```bash
#!/bin/bash
DATE=$(date +%Y-%m-%d_%H-%M-%S)
BACKUP_DIR="/backups/agency-$DATE"

mkdir -p $BACKUP_DIR

# Backup Database
pg_dump -U agency_user agency_platform > $BACKUP_DIR/db.sql

# Backup Files
cp -r /var/www/agency-platform $BACKUP_DIR/files

# Compress
tar -czf $BACKUP_DIR.tar.gz $BACKUP_DIR
rm -rf $BACKUP_DIR

# Upload to S3 (اختياري)
# aws s3 cp $BACKUP_DIR.tar.gz s3://your-bucket/

# Keep only 7 days
find /backups -name "*.tar.gz" -mtime +7 -delete
```

```bash
# جعل السكريبت قابل للتنفيذ
chmod +x /usr/local/bin/backup-agency.sh

# إضافة لـ cron (يومياً 3 صباحاً)
crontab -e
# أضف:
0 3 * * * /usr/local/bin/backup-agency.sh
```

---

## 📊 التكلفة المتوقعة شهرياً

| البند | التكلفة |
|-------|---------|
| VPS (DigitalOcean) | $6-12 |
| نطاق (.com) | $1/شهر ($12/سنة) |
| SSL | مجاني (Let's Encrypt) |
| **الإجمالي** | **$7-13/شهر** |

---

## 🎯 خيار بديل: نشر سهل على Railway

```bash
# 1. ارفع المشروع لـ GitHub
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOU/agency-platform.git
git push -u origin main

# 2. ادخل على https://railway.app
# 3. New Project → Deploy from GitHub
# 4. Add PostgreSQL من Marketplace
# 5. اضبط المتغيرات في Settings
# 6. Deploy!

# Railway يتكفل بكل شيء!
```

**تكلفة Railway:**
- مجاني: $5 رصيد شهرياً
- Standard: $5-20/شهر

---

## ✅ قائمة التحقق قبل الإطلاق

- [ ] نسخة احتياطية من قاعدة البيانات
- [ ] JWT_SECRET قوي
- [ ] SSL مفعّل
- [ ] جدار الحماية مفعّل
- [ ] .env ملف آمن وغير مرفوع لـ Git
- [ ] نسخ احتياطي تلقائي
- [ ] مراقبة السجلات (Logs)
- [ ] اختبار جميع الميزات
- [ ] بيانات مستخدمين تجريبية محذوفة
- [ ] معدل الطلبات (Rate Limiting) مفعّل

---

## 📞 بعد الإطلاق

### مراقبة الأداء

```bash
# موارد الخادم
htop
df -h
free -m

# سجلات Nginx
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log

# سجلات PM2
pm2 logs
```

### تنبيهات

```bash
# استخدم UptimeRobot (مجاني)
https://uptimerobot.com/

# راقب:
- Uptime (يجب أن يكون 99.9%+)
- Response Time
- SSL Expiry
```

---

## 🎉 مبروك! منصتك الآن_live_

**الرابط:** `https://yourdomain.com`

**للوصول:**
- المدير: `admin@agency.com` / `admin123`
- غيّر كلمات المرور فوراً!
