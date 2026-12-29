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

export function setSessionCookie(res, user) {
  const token = jwt.sign({ sub: String(user.id), role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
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
      ? 'SELECT id, name, email FROM shop_admins WHERE id = ?'
      : 'SELECT id, name, email, phone, city FROM users WHERE id = ?',
    [payload.sub],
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
