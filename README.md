# Agency Platform - منصة الوكالة

منصة متكاملة لإدارة وكالة رقمية، مصممة لتكون المركز الأساسي للفريق لإدارة المهام، المشاريع، والعملاء.

## 🚀 التقنيات المستخدمة

### Frontend
- React 18
- Vite
- TailwindCSS
- React Router

### Backend
- Node.js
- Express
- PostgreSQL
- JWT Authentication

## 📋 الميزات الأساسية

- ✅ إدارة المهام (Task Management)
- ✅ تتبع الوقت (Time Tracking)
- ✅ إدارة المشاريع والعملاء
- ✅ لوحات التقارير والتحليلات
- ✅ متابعة العميل لمراحل العمل
- ✅ نظام صلاحيات (مدير، موظف، عميل)

## 🏗️ هيكل المشروع

```
agency-platform/
├── backend/          # Node.js + Express API
├── frontend/         # React + Vite
└── database/         # SQL Scripts
```

## 🛠️ التثبيت والتشغيل

### المتطلبات
- Node.js 18+
- PostgreSQL 15+

### خطوات التثبيت

1. تثبيت_dependencies للخلفية:
```bash
cd backend && npm install
```

2. تثبيت_dependencies للواجهة:
```bash
cd frontend && npm install
```

3. إعداد قاعدة البيانات:
```bash
psql -U postgres -f database/schema.sql
```

4. تشغيل الخلفية:
```bash
cd backend && npm run dev
```

5. تشغيل الواجهة:
```bash
cd frontend && npm run dev
```

## 👥 الصلاحيات

| الدور | الصلاحيات |
|-------|----------|
| **مدير** | وصول كامل - إدارة فريق، مشاريع، عملاء، تقارير |
| **موظف** | عرض/تحديث مهامه، تسجيل وقت، متابعة مشاريع |
| **عميل** | متابعة مشاريعه ومراحل العمل فقط |

---

**تم التطوير بواسطة:** وكالة أصفار
**الرخصة:** جميع الحقوق محفوظة
