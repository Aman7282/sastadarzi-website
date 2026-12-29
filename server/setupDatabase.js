import {ensureCms} from './cmsSchema.js';
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const { DB_HOST, DB_USER, DB_PASSWORD = '', DB_NAME, DB_PORT = '3306', ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Store Admin' } = process.env;
const missing = ['DB_HOST', 'DB_USER', 'DB_NAME'].filter((key) => !process.env[key]);

if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}
if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) {
  throw new Error('DB_NAME may contain only letters, numbers, and underscores.');
}
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72) {
  throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of 12 to 72 UTF-8 bytes before initializing the database.');
}
const email = ADMIN_EMAIL.trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
  throw new Error('ADMIN_EMAIL must be a valid email address.');
}

let connection;
try {
  connection = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    multipleStatements: true,
  });
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await connection.query(schema);
  await ensureCms(connection);

  const [existing] = await connection.execute('SELECT id FROM shop_admins WHERE email = ?', [email]);
  if (!existing.length) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await connection.execute(
      'INSERT INTO shop_admins (name, email, password_hash) VALUES (?, ?, ?)',
      [ADMIN_NAME.trim().slice(0, 120) || 'Store Admin', email, passwordHash],
    );
  }

  console.log(`Database "${DB_NAME}" is ready.`);
} finally {
  if (connection) {
    await connection.end();
  }
}
