import {randomUUID} from 'node:crypto';
import 'dotenv/config';
import jwt from 'jsonwebtoken';
import { pool, asyncRoute } from './db.js';

const cookieName = 'sastadarzi_session';
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

export async function setSessionCookie(res, user) {
  const admin = user.role==='admin';
  const seconds = admin ? 8*3600 : 7*86400;
  const jti = randomUUID();
  if (admin) {
    await pool.query('DELETE FROM cms_sessions WHERE expires <= ?', [Date.now()]);
    await pool.execute('INSERT INTO cms_sessions (id,admin_id,expires) VALUES (?,?,?)',[jti,user.id,Date.now()+seconds*1000]);
  }
  const token = jwt.sign({ sub:String(user.id),role:user.role,jti },process.env.JWT_SECRET,{expiresIn:seconds});
  res.cookie(cookieName,token,{...cookieOptions,maxAge:seconds*1000});
}

export async function revokeAdmin(req) {
  let token;
  try {token=jwt.verify(req.cookies[cookieName],process.env.JWT_SECRET);} catch {return;}
  if(token.role!=='admin'||!token.jti) return;
  await pool.execute('DELETE FROM cms_sessions WHERE id=? AND admin_id=?',[token.jti,token.sub]);
  req.cmsActor='Admin #'+token.sub;
}

export function clearSessionCookie(res) {
  res.clearCookie(cookieName, cookieOptions);
}

export const requireAuth = asyncRoute(async (req, res, next) => {
  const token = req.cookies[cookieName];
  if (!token) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    }
    throw error;
  }

  const isAdmin = payload.role === 'admin';
  if (!isAdmin && payload.role !== 'customer') {
    clearSessionCookie(res);
    return res.status(401).json({ error: 'Your session is invalid. Please sign in again.' });
  }
  const [accounts] = await pool.execute(
    isAdmin
      ? 'SELECT a.id,a.name,a.email FROM shop_admins a JOIN cms_sessions s ON a.id=s.admin_id WHERE a.id=? AND s.id=? AND s.expires>?'
      : 'SELECT id, name, email, phone, city FROM users WHERE id = ?',
    isAdmin?[payload.sub,payload.jti || "",Date.now()]:[payload.sub],
  );
  if (!accounts.length) {
    clearSessionCookie(res);
    return res.status(401).json({ error: 'Your account is no longer available. Please sign in again.' });
  }

  req.user = { ...accounts[0], role: payload.role };
  next();
});

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access is required.' });
  }
  next();
}
