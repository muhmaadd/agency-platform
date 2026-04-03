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

async function changeAdminPassword() {
  const newPassword = 'H@m0o2012';
  const email = 'admin@agency.com';

  try {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);

    const result = await pool.query(
      `UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING id, name, email`,
      [hash, email]
    );

    if (result.rows.length > 0) {
      console.log('\n✅ تم تغيير كلمة المرور بنجاح!\n');
      console.log('┌────────────────────────────────────────────┐');
      console.log('│      بيانات تسجيل الدخول الجديدة         │');
      console.log('├────────────────────────────────────────────┤');
      console.log(`│ البريد: ${email.padEnd(28)}│`);
      console.log(`│ كلمة المرور: ${newPassword.padEnd(22)}│`);
      console.log('└────────────────────────────────────────────┘\n');
    } else {
      console.log('❌ المستخدم غير موجود');
    }

    await pool.end();
  } catch (error) {
    console.error('Error:', error);
    await pool.end();
    process.exit(1);
  }
}

changeAdminPassword();
