# دليل الإعداد والتشغيل - منصة الوكالة

## المتطلبات الأساسية

قبل البدء، تأكد من تثبيت:

1. **Node.js** (إصدار 18 أو أحدث)
   ```bash
   node --version
   ```

2. **PostgreSQL** (إصدار 15 أو أحدث)
   ```bash
   psql --version
   ```

---

## خطوة 1: إعداد قاعدة البيانات

### 1.1 إنشاء قاعدة البيانات

```bash
# الدخول إلى PostgreSQL
psql -U postgres

# إنشاء قاعدة البيانات
CREATE DATABASE agency_platform;

# الخروج
\q
```

### 1.2 إنشاء الجداول

```bash
# تطبيق مخطط قاعدة البيانات
psql -U postgres -d agency_platform -f ~/agency-platform/database/schema.sql
```

---

## خطوة 2: إعداد الـ Backend

### 2.1 تثبيت المكاتب

```bash
cd ~/agency-platform/backend
npm install
```

### 2.2 إعداد ملف البيئة

```bash
# نسخ ملف البيئة النموذجي
cp .env.example .env

# تحرير ملف .env وإدخال بيانات قاعدة البيانات
nano .env
```

### 2.3 تعديل ملف .env

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=agency_platform
DB_USER=postgres
DB_PASSWORD=كلمة_مرور_postgres_الخاصة_بك

JWT_SECRET=مفتاح_سري_طويل_جداً_للتوقيع
JWT_EXPIRE=7d

FRONTEND_URL=http://localhost:5173
```

### 2.4 تشغيل الـ Backend

```bash
# تشغيل في وضع التطوير
npm run dev
```

يجب أن ترى رسالة:
```
✅ Connected to PostgreSQL database
🚀 Agency Platform Backend Started
```

---

## خطوة 3: إعداد الـ Frontend

### 3.1 تثبيت المكاتب

```bash
cd ~/agency-platform/frontend
npm install
```

### 3.2 تشغيل الـ Frontend

```bash
npm run dev
```

يجب أن ترى رسالة:
```
  ➜  Local:   http://localhost:5173/
```

---

## خطوة 4: الوصول للمنصة

افتح المتصفح واذهب إلى:
```
http://localhost:5173
```

### بيانات دخول تجريبية

لإنشاء مستخدم مدير، استخدم API مباشرة أو عدّل قاعدة البيانات:

```sql
-- إنشاء مستخدم مدير (كلمة المرور: password123)
INSERT INTO users (name, email, password_hash, role)
VALUES (
  'مدير النظام',
  'admin@agency.com',
  '$2b$10$KIXxwJz8T5z5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q',
  'admin'
);
```

**ملاحظة:** لتوليد hash لكلمة مرور، استخدم bcrypt في Node.js:

```javascript
const bcrypt = require('bcrypt');
const salt = await bcrypt.genSalt(10);
const hash = await bcrypt.hash('password123', salt);
console.log(hash);
```

---

## حل المشاكل الشائعة

### خطأ في الاتصال بقاعدة البيانات

```
Error: connect ECONNREFUSED
```

**الحل:** تأكد من تشغيل PostgreSQL:
```bash
# على Mac
brew services start postgresql

# على Linux
sudo systemctl start postgresql
```

### خطأ CORS

**الحل:** تأكد من أن FRONTEND_URL في ملف .env يطابق منفذ الـ Frontend

### المنفذ مشغول

```
Error: listen EADDRINUSE
```

**الحل:** غيّر المنفذ في ملف .env أو أوقف العملية التي تستخدمه:
```bash
# معرفة العملية
lsof -i :5000

# إيقاف العملية
kill -9 <PID>
```

---

## الأوامر المفيدة

### Backend

```bash
cd ~/agency-platform/backend

# تشغيل في وضع التطوير
npm run dev

# تشغيل في وضع الإنتاج
npm start

# تثبيت مكاتب جديدة
npm install <package-name>
```

### Frontend

```bash
cd ~/agency-platform/frontend

# تشغيل في وضع التطوير
npm run dev

# بناء للإنتاج
npm run build

# معاينة الإنتاج
npm run preview
```

### Database

```bash
# الدخول إلى قاعدة البيانات
psql -U postgres -d agency_platform

# عرض الجداول
\dt

# وصف جدول
\d users

# خروج
\q
```

---

## هيكل المشروع

```
agency-platform/
├── backend/
│   ├── src/
│   │   ├── config/         # إعدادات قاعدة البيانات
│   │   ├── controllers/    # منطق الأعمال
│   │   ├── middleware/     # المصادقة والصلاحيات
│   │   ├── models/         # نماذج البيانات
│   │   ├── routes/         # واجهات API
│   │   └── index.js        # نقطة الدخول
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/     # مكونات React
│   │   ├── pages/          # الصفحات الرئيسية
│   │   ├── store/          # إدارة الحالة (Zustand)
│   │   ├── utils/          # دوال مساعدة
│   │   ├── App.jsx         # مكون التطبيق الرئيسي
│   │   └── main.jsx        # نقطة الدخول
│   └── package.json
├── database/
│   └── schema.sql          # مخطط قاعدة البيانات
└── README.md
```

---

## الميزات المتاحة

### ✅ النسخة الحالية

| الميزة | الحالة |
|--------|--------|
| تسجيل الدخول والمصادقة | ✅ |
| نظام الصلاحيات (مدير، موظف، عميل) | ✅ |
| إدارة المشاريع | ✅ |
| إدارة المهام (Kanban) | ✅ |
| تتبع الوقت | ✅ |
| إدارة العملاء | ✅ |
| التقارير والتحليلات | ✅ |
| بوابة العميل | ✅ |
| لوحة التحكم | ✅ |

### 🚀 ميزات قادمة مقترحة

- [ ] نظام المحادثات والدردشة
- [ ] إدارة الملفات والمرفقات
- [ ] التقويم وجدولة الاجتماعات
- [ ] الفواتير والمدفوعات
- [ ] التكامل مع أدوات خارجية (Slack, GitHub)
- [ ] إشعارات البريد الإلكتروني
- [ ] تطبيق الجوال

---

## الدعم والمساعدة

لأي استفسار أو مشكلة، راجع:
- ملف `README.md` الرئيسي
- ملفات التوثيق في المجلد
