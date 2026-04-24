/**
 * Script untuk generate hash password admin dan update database
 * Jalankan: node db/seed.js
 */
const bcrypt = require('bcryptjs');
const pool = require('./connection');

async function seed() {
  try {
    const password = 'admin123';
    const hash = await bcrypt.hash(password, 10);
    console.log('Hash generated:', hash);

    await pool.query(
      'UPDATE users SET password = ? WHERE username = ?',
      [hash, 'admin']
    );
    console.log('✅ Password admin berhasil diperbarui.');
    console.log('   Username: admin');
    console.log('   Password: admin123');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

seed();
