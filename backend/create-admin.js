import bcrypt from 'bcrypt';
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

async function createAdmin() {
  const name = 'مدير النظام';
  const email = 'admin@agency.com';
  const password = 'admin123';
  const role = 'admin';

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET role = $4
       RETURNING id, name, email, role`,
      [name, email, passwordHash, role]
    );

    console.log('\n✅ تم إنشاء المستخدم بنجاح!\n');
    console.log('┌─────────────────────────────────────┐');
    console.log('│      بيانات تسجيل الدخول           │');
    console.log('├─────────────────────────────────────┤');
    console.log(`│ البريد: ${email.padEnd(26)}│`);
    console.log(`│ كلمة المرور: ${password.padEnd(20)}│`);
    console.log('│ الصلاحية: مدير (admin)             │');
    console.log('└─────────────────────────────────────┘\n');

    await pool.end();
  } catch (error) {
    console.error('Error:', error);
    await pool.end();
    process.exit(1);
  }
}

createAdmin();
