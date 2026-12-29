import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const required = ['DB_HOST', 'DB_USER', 'DB_NAME', 'CRM_ADMIN_EMAIL', 'CRM_ADMIN_PASSWORD'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.CRM_ADMIN_EMAIL) || process.env.CRM_ADMIN_EMAIL.length > 190) {
  throw new Error('CRM_ADMIN_EMAIL must be a valid email address.');
}
if (Buffer.byteLength(process.env.CRM_ADMIN_PASSWORD, 'utf8') < 12 || Buffer.byteLength(process.env.CRM_ADMIN_PASSWORD, 'utf8') > 72) {
  throw new Error('CRM_ADMIN_PASSWORD must be 12 to 72 UTF-8 bytes long.');
}
if (!/^[A-Za-z0-9_]+$/.test(process.env.DB_NAME)) {
  throw new Error('DB_NAME may contain only letters, numbers, and underscores.');
}

let connection;
try {
  connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    multipleStatements: true,
    charset: 'utf8mb4',
  });
  await connection.query(await readFile(new URL('./base.sql', import.meta.url), 'utf8'));
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await connection.query(schema);

  const email = process.env.CRM_ADMIN_EMAIL.trim().toLowerCase();
  const [admins] = await connection.execute('SELECT id FROM admins WHERE email = ? LIMIT 1', [email]);
  if (!admins.length) {
    const passwordHash = await bcrypt.hash(process.env.CRM_ADMIN_PASSWORD, 12);
    await connection.execute(
      'INSERT INTO admins (name, email, role, password_hash) VALUES (?, ?, ?, ?)',
      [process.env.CRM_ADMIN_NAME?.trim().slice(0, 120) || 'CRM Administrator', email, 'super_admin', passwordHash],
    );
  }
  console.log(`Node CRM database setup complete for "${process.env.DB_NAME}".`);
} finally {
  if (connection) await connection.end();
}
