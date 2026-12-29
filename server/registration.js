import { randomInt, randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import svgCaptcha from 'svg-captcha';
import { pool } from './db.js';
import { BLOCKED_DOMAINS } from './disposable.js';

const alphabet = '346789ACDEFGHJKMNPQRTUVWXY';
const digest = (id, answer) => createHmac('sha256', process.env.JWT_SECRET)
  .update('signup:'+id+':'+answer).digest();

export async function issueCaptcha(_req, res) {
  const id = randomUUID();
  const answer = Array.from({length:6}, () => alphabet[randomInt(alphabet.length)]).join('');
  const svg = svgCaptcha(answer,{width:220,height:72,fontSize:52,noise:4});
  await pool.execute('DELETE FROM signup_challenges WHERE expires <= ? LIMIT 200',[Date.now()]);
  await pool.execute('INSERT INTO signup_challenges (id,solution,expires) VALUES (?,?,?)',
    [id,digest(id,answer),Date.now()+300000]);
  res.set('Cache-Control','no-store').json({id,image:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')});
}

export async function consume({captchaId, captchaAnswer}) {
  if (typeof captchaId !== 'string' || !/^[a-f0-9-]{36}$/.test(captchaId)) return false;
  const [[row]] = await pool.execute('SELECT solution,expires FROM signup_challenges WHERE id=?',[captchaId]);
  if (!row) return false;
  // Only the request that deletes this challenge may check the answer.
  const [result] = await pool.execute('DELETE FROM signup_challenges WHERE id=?',[captchaId]);
  return result.affectedRows === 1 && row.expires > Date.now() &&
    typeof captchaAnswer === 'string' && timingSafeEqual(row.solution,digest(captchaId,captchaAnswer.trim().toUpperCase()));
}

export async function registerCustomer(body) {
  if (!await consume(body)) return {error:'Incorrect or expired image code. Please enter the new code.'};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim();
  const city = String(body.city || '').trim();
  const password = String(body.password || '');
  if (name.length < 2 || name.length > 100 || phone.length > 20 || city.length > 100)
    return {error:'Check the length of your name, phone and city.'};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>150)
    return {error:'Enter a valid email address.'};
  const [local,domain] = email.split('@');
  if (BLOCKED_DOMAINS.has(domain)) return {error:'Please use a permanent email address.'};
  if (password.length < 10 || Buffer.byteLength(password)>72)
    return {error:'Password must be at least 10 characters and no more than 72 UTF-8 bytes.'};
  const gmail = domain === 'gmail.com' || domain === 'googlemail.com';
  const mailbox = local.split('+')[0].replaceAll('.','');
  if (gmail && !/^[a-z0-9]{1,30}$/.test(mailbox)) return {error:'Enter a valid Gmail address.'};
  const hash = await bcrypt.hash(password,12);
  const user = {id:randomUUID(),name,email,phone,city,role:'customer'};
  const db = await pool.getConnection();
  const conflict = {error:'Email already registered. Please sign in.',status:409};
  let locked = false;
  try {
    if (gmail) {
      const [[lock]] = await db.execute('SELECT GET_LOCK(?, 3) AS acquired',['sd-signup-'+mailbox]);
      if (!lock.acquired) return {error:'Please try again shortly.',status:503};
      locked = true;
      const [duplicates] = await db.execute(`SELECT 1 FROM users
        WHERE LOWER(SUBSTRING_INDEX(email,'@',-1)) IN ('gmail.com','googlemail.com')
        AND REPLACE(SUBSTRING_INDEX(SUBSTRING_INDEX(LOWER(email),'@',1),'+',1),'.','')=? LIMIT 1`,[mailbox]);
      if (duplicates.length) return conflict;
    }
    const now = Date.now();
    await db.execute('INSERT INTO users (id,name,email,phone,city,password_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',
      [user.id,name,email,phone,city,hash,now,now]);
    return {user};
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return conflict;
    throw error;
  } finally {
    try {
      if (locked) await db.execute('SELECT RELEASE_LOCK(?)',['sd-signup-'+mailbox]);
    } finally {db.release();}
  }
}
