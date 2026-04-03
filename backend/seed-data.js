import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'agency_platform',
  user: process.env.DB_USER || 'agnetasfar',
  password: process.env.DB_PASSWORD || '',
});

async function seedData() {
  console.log('🌱 جاري إضافة البيانات التجريبية...\n');

  try {
    // إنشاء موظفين
    const employees = [
      { name: 'أحمد محمد', email: 'ahmed@agency.com', role: 'employee' },
      { name: 'فاطمة علي', email: 'fatima@agency.com', role: 'employee' },
      { name: 'شركة الأفق', email: 'client@horizon.com', role: 'client' },
    ];

    for (const emp of employees) {
      const bcrypt = await import('bcrypt');
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash('password123', salt);

      await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING`,
        [emp.name, emp.email, hash, emp.role]
      );
      console.log(`✅ تم إضافة: ${emp.name}`);
    }

    // إنشاء عملاء
    const clients = [
      { name: 'شركة التقنية المتقدمة', email: 'info@techpro.com', company_name: 'TechPro', phone: '0501234567' },
      { name: 'مؤسسة الرؤية', email: 'contact@ruya.com', company_name: 'الرؤية', phone: '0502345678' },
      { name: 'شركة الإبداع', email: 'hello@ibdaa.com', company_name: 'إبداع', phone: '0503456789' },
    ];

    for (const client of clients) {
      const result = await pool.query(
        `INSERT INTO clients (name, email, company_name, phone)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE SET name = $1
         RETURNING id`,
        [client.name, client.email, client.company_name, client.phone]
      );
      console.log(`✅ تم إضافة العميل: ${client.company_name}`);
    }

    // إنشاء مشاريع
    const projects = [
      { name: 'تطوير موقع إلكتروني', client: 'TechPro', status: 'active', budget: 15000 },
      { name: 'تطبيق جوال', client: 'الرؤية', status: 'planning', budget: 25000 },
      { name: 'هوية بصرية', client: 'إبداع', status: 'active', budget: 8000 },
    ];

    for (const proj of projects) {
      const clientResult = await pool.query('SELECT id FROM clients WHERE company_name = $1', [proj.client]);
      if (clientResult.rows.length > 0) {
        const clientId = clientResult.rows[0].id;
        const adminResult = await pool.query("SELECT id FROM users WHERE email = 'admin@agency.com'");
        const adminId = adminResult.rows[0].id;

        await pool.query(
          `INSERT INTO projects (name, description, client_id, status, budget, start_date, created_by)
           VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, $6)
           ON CONFLICT DO NOTHING`,
          [proj.name, `مشروع ${proj.name}`, clientId, proj.status, proj.budget, adminId]
        );
        console.log(`✅ تم إضافة المشروع: ${proj.name}`);
      }
    }

    // إنشاء مهام
    const adminResult = await pool.query("SELECT id FROM users WHERE email = 'admin@agency.com'");
    const adminId = adminResult.rows[0].id;

    const ahmedResult = await pool.query("SELECT id FROM users WHERE email = 'ahmed@agency.com'");
    const ahmedId = ahmedResult.rows.length > 0 ? ahmedResult.rows[0].id : adminId;

    const projectResult = await pool.query('SELECT id FROM projects LIMIT 1');
    const projectId = projectResult.rows.length > 0 ? projectResult.rows[0].id : null;

    if (projectId) {
      const tasks = [
        { title: 'تصميم الواجهات', priority: 'high', status: 'in_progress' },
        { title: 'برمجة الصفحة الرئيسية', priority: 'medium', status: 'todo' },
        { title: 'اختبار الوظائف', priority: 'low', status: 'todo' },
        { title: 'مراجعة الكود', priority: 'high', status: 'review' },
      ];

      for (const task of tasks) {
        await pool.query(
          `INSERT INTO tasks (title, project_id, assigned_to, created_by, priority, status)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT DO NOTHING`,
          [task.title, projectId, ahmedId, adminId, task.priority, task.status]
        );
        console.log(`✅ تم إضافة المهمة: ${task.title}`);
      }
    }

    console.log('\n✨ تم إضافة البيانات التجريبية بنجاح!');
    console.log('\n📋 بيانات الدخول:');
    console.log('┌─────────────────────────────────────────┐');
    console.log('│ المدير: admin@agency.com / admin123    │');
    console.log('│ الموظف: ahmed@agency.com / password123 │');
    console.log('│ العميل: client@horizon.com / password123│');
    console.log('└─────────────────────────────────────────┘\n');

    await pool.end();
  } catch (error) {
    console.error('Error:', error);
    await pool.end();
    process.exit(1);
  }
}

seedData();
