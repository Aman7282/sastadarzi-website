import { randomBytes, createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { pool } from '../../server/db.js';

const digest = token => createHash('sha256').update(token).digest('hex');

export async function passwordAction(action,body,ok,fail) {
  if (action === 'forgotPassword') {
    const {SMTP_URL,SENDMAIL_PATH,MAIL_FROM,PUBLIC_ORIGIN} = process.env;
    if ((!SMTP_URL && !SENDMAIL_PATH) || !MAIL_FROM || !PUBLIC_ORIGIN?.startsWith('https://')) {
      return fail('Password reset email is unavailable. Please contact support.',503);
    }
    const [[account]] = await pool.execute('SELECT id,email FROM users WHERE email=?',[String(body.email || '').trim()]);
    if (account) {
      const token = randomBytes(32).toString('hex');
      await pool.execute('REPLACE INTO crm_resets (user_id,digest,expires) VALUES (?,?,?)',
        [account.id,digest(token),Date.now()+1800000]);
      const link = new URL('/app/user/reset-password?token='+token,PUBLIC_ORIGIN);
      nodemailer.createTransport(SMTP_URL || {sendmail:true,path:SENDMAIL_PATH,newline:"unix"}).sendMail({
        from:MAIL_FROM,to:account.email,subject:'Reset your Sasta Darzi password',
        text:'Use this link within 30 minutes to reset your password. If you did not request this, ignore this email.\n'+link
      }).catch(error=>console.error('Reset email failed',error.code));
    }
    return ok({message:'Check your inbox if your email is registered.'});
  }
  const hash = digest(String(body.token || ''));
  const [[user]] = await pool.execute(`SELECT u.email,u.id FROM users u JOIN crm_resets r ON u.id=r.user_id
    WHERE r.digest=? AND r.expires>?`,[hash,Date.now()]);
  if (!user) return fail('Invalid or expired reset link');
  if (action === 'verifyResetToken') return ok({valid:true,email:user.email});
  const password = String(body.newPassword || '');
  if (password.length<10 || Buffer.byteLength(password)>72) return fail('Use at least 10 characters and up to 72 bytes');
  const newHash = await bcrypt.hash(password,12);
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [used] = await db.execute('DELETE FROM crm_resets WHERE digest=? AND expires>?',[hash,Date.now()]);
    if (!used.affectedRows) {
      await db.rollback();
      return fail('Invalid or expired reset link');
    }
    await db.execute('UPDATE users SET password_hash=?,updated_at=? WHERE id=?',[newHash,Date.now(),user.id]);
    await db.commit();
    return ok({message:'Password updated',email:user.email});
  } catch(error) {
    await db.rollback();
    throw error;
  } finally {db.release();}
}
