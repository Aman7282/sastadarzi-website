import {publicContent} from './content.js';
import { issueCaptcha } from './registration.js';
import 'dotenv/config';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { pool } from './db.js';
import apiRouter from './routes.js';

import portalAction from '../portal/server/index.js';
import { rateLimit } from 'express-rate-limit';

export const app = express();
const port = Number(process.env.PORT || 3001);
const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadDirectory = path.join(serverDirectory, 'uploads');
const clientDirectory = path.resolve('dist');
const clientIndex = path.join(clientDirectory, 'index.html');

if (process.env.APP_MOUNT) {
  app.use((req, res, next) => {
    const mount = process.env.APP_MOUNT;
    if (req.url.startsWith(mount+'/')) req.url = req.url.slice(mount.length);
    next();
  });
}
app.disable('x-powered-by');
app.use(['/admin','/account','/app'],(_req,res,next)=>{
  res.set('X-Robots-Tag','noindex');
  next();
});
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://api.emailjs.com'],
      frameSrc: ["'self'", 'https:'],
    },
  },
}));
const tooMany = {success:false,error:'Too many attempts. Please wait and try again.'};
const signupLimit = rateLimit({windowMs:900000,limit:10,message:tooMany});
app.get('/app/signup-captcha', rateLimit({windowMs:900000,limit:40,message:tooMany}), issueCaptcha);
app.post('/api/auth/register', signupLimit);
app.all('/app/api', (req,res,next) => String(req.query.action)==='userRegister'
  ? signupLimit(req,res,next) : next());
const portalLimit = rateLimit({ windowMs: 900000, limit: 15, message:tooMany,
  skip: req => !['adminLogin','userLogin','userRegister','forgotPassword'].includes(String(req.query.action)) });
app.get('/app/backend/api.php', (req, res, next) => {
  if (req.query.action !== 'getImage') return next();
  res.type('svg').send('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 400"><rect width="320" height="400" fill="#f7f4ef"/><text x="160" y="200" text-anchor="middle" font-family="sans-serif" fill="#635c52">Original image unavailable</text></svg>');
});
app.all('/app/api', portalLimit, express.json({ limit: '12mb' }), portalAction);
app.use('/app', express.static(path.join(clientDirectory,'app'), { index: false }));
app.get(/^\/app(?:\/.*)?$/, (_req,res) => res.sendFile(path.join(clientDirectory,'app','index.html')));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use((req, _res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});
app.use('/uploads', express.static(uploadDirectory, { maxAge: '7d', immutable: true, fallthrough: false }));
app.use('/api', apiRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));
publicContent(app);
app.use(express.static(clientDirectory, { index: false }));
app.use((req, res, next) => {
  if (req.method !== 'GET' || !req.accepts('html') || !existsSync(clientIndex)) return next();
  res.sendFile(clientIndex);
});
app.use((req, res) => res.status(404).json({ error: 'Resource not found.' }));
app.use((error, _req, res, _next) => {
  const status = Number(error.status || error.statusCode) || (
    error.code === 'ER_DUP_ENTRY' ? 409 : error instanceof multer.MulterError ? 400 : 500
  );
  if (status >= 500) console.error(error.code || error.name);
  const message = status >= 500
    ? 'The server could not complete this request. Please try again later.'
    : error.code === 'ER_DUP_ENTRY'
      ? 'A record with the same email, URL slug, or SKU already exists.'
      : String(error.message || 'The request could not be completed.');
  res.status(status).json({ error: message });
});

if (process.env.NODE_ENV !== 'test') try {
  await pool.query('SELECT 1');
  app.listen(port, () => {
    console.log(`SastaDarzi API listening on http://127.0.0.1:${port}`);
  });
} catch (error) {
  console.error('Unable to connect to MySQL. Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME in .env.');
  console.error(error.message);
  process.exitCode = 1;
}
