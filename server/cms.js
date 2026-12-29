import {productOptions} from '../shared/content.js';
import {randomUUID} from 'node:crypto';
import {rateLimit} from 'express-rate-limit';
import {pool} from './db.js';
import {requireAuth,requireAdmin} from './auth.js';
import {consume} from './registration.js';

function field(value,limit) {
  if (value == null) return '';
  if (typeof value !== 'string' || value.length>limit)
    throw Object.assign(new Error('Invalid field or text too long.'),{status:400});
  return value.trim();
}

export function details(body) {
  let input=body.details;
  if(typeof input==='string'){
    try { input=JSON.parse(input); } catch { throw Object.assign(new Error('Invalid metadata.'),{status:400}); }
  }
  const limits = {metaTitle:90,metaDescription:200,focus:120,alt:200,socialTitle:100,socialDescription:250,
    brand:100,material:150,color:100,fit:200,care:600,delivery:600,returns:600,mpn:100,
    tags:300,bio:600,takeaways:1500,authorUrl:500,canonical:500};
  const obj = {};
  for (const [key,limit] of Object.entries(limits)) {
    const text=field(input?.[key],limit);
    if(text) obj[key]=text;
  }
  if (obj.canonical && !/^\/[a-z0-9][a-z0-9/-]*$/i.test(obj.canonical))
    throw Object.assign(new Error('Use a local canonical path beginning with /.'),{status:400});
  if (obj.authorUrl && !/^https:\/\/[^\s]+$/.test(obj.authorUrl))
    throw Object.assign(new Error('Author URL must start with https://.'),{status:400});
  const invalid = message => Object.assign(new Error(message),{status:400});
  if (input?.options != null) {
    if (!Array.isArray(input.options) || input.options.some(key=>typeof key!=='string'||!Object.hasOwn(productOptions,key)))
      throw invalid('Choose valid product options.');
    obj.options=[...new Set(input.options)];
  }
  if (input?.faqs != null) {
    if (!Array.isArray(input.faqs) || input.faqs.length>20) throw invalid('Use at most 20 FAQs.');
    obj.faqs=input.faqs.map(pair=>{
      const question=field(pair?.question,240);
      const answer=field(pair?.answer,2000);
      if (!question || !answer) throw invalid('Complete each FAQ question and answer.');
      return {question,answer};
    });
  }
  obj.noindex = input?.noindex === true;
  return JSON.stringify(obj);
}

export function cmsRoutes(router) {
  router.use((req,res,next)=>{
    if (/^\/(auth|admin)(\/|$)/i.test(req.path)) res.set('Cache-Control','private, no-store');
    const path=req.path;
    const login = /^\/auth\/login\/?$/i.test(req.path);
    const logout = /^\/auth\/logout\/?$/i.test(req.path);
    const admin = /^\/admin\//i.test(req.path);
    if (admin || login || logout) {
      if (!['GET','HEAD'].includes(req.method) && req.headers.origin &&
        process.env.NODE_ENV==='production' && !['https://sastadarzi.com','https://www.sastadarzi.com'].includes(req.headers.origin))
        return res.status(403).json({error:'Invalid request origin.'});
      res.once('finish',()=>{
        if (!admin && !req.cmsActor && !(login && req.body?.adminOnly)) return;
        if (admin && req.method==='GET' && res.statusCode<400 && !path.startsWith('/admin/inquiries')) return;
        const action = login ? 'CMS sign in' : logout ? 'CMS sign out' : req.method+' '+path.slice(0,95);
        pool.execute('INSERT INTO cms_activity (actor,event,result) VALUES (?,?,?)',
          [req.cmsActor || (req.user?.role==='admin'?req.user.email:null),action,res.statusCode])
          .catch(err=>console.error('Activity log failed',err.code));
      });
    }
    next();
  });
  router.post('/inquiries',rateLimit({windowMs:900000,limit:8,message:{error:'Please try again later.'}}),async(req,res)=>{
    const b=req.body;
    if (!await consume(b)) return res.status(400).json({error:'Please enter the new image code and try again.'});
    const name=field(b.fullName,120),phone=field(b.phone,32),email=field(b.email,190);
    const message=field(b.designNotes,4000);
    if (!['contact','home','shop'].includes(b.kind) || name.length<2 || !/^[+()0-9 .-]+$/.test(phone) ||
      !/^\d{7,15}$/.test(phone.replace(/\D/g,'')) || (email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)))
      return res.status(400).json({error:'Check your name, phone and email.'});
    const data={};
    for (const k of ['garmentType','serviceType','appointmentDate','timeSlot','sector','pickupAddress','subject'])
      data[k]=field(b[k],k==='pickupAddress'?600:150);
    if ((b.kind==='contact'&&!message)||(b.kind==='home'&&!data.pickupAddress) ||
      (b.kind!=='contact'&&(!data.serviceType||!data.timeSlot)) ||
      (data.appointmentDate&&!/^\d{4}-\d{2}-\d{2}$/.test(data.appointmentDate)))
      return res.status(400).json({error:'Complete the required request details.'});
    const reference='SD-'+randomUUID().slice(0,13).toUpperCase();
    await pool.execute('INSERT INTO cms_inquiries (reference,kind,name,phone,email,message,details) VALUES (?,?,?,?,?,?,?)',
      [reference,b.kind,name,phone,email,message,JSON.stringify(data)]);
    res.status(201).json({reference});
  });
  router.get('/admin/inquiries',requireAuth,requireAdmin,async(req,res)=>{
    const search='%'+String(req.query.q||'').slice(0,100)+'%';
    const params=[String(req.query.status||''),String(req.query.kind||'')];
    const where=' WHERE (?="" OR status=?) AND (?="" OR kind=?) AND (name LIKE ? OR email LIKE ? OR phone LIKE ? OR reference LIKE ?)';
    const values=[params[0],params[0],params[1],params[1],search,search,search,search];
    const offset=Math.min(1000000,Math.max(0,parseInt(req.query.offset,10)||0));
    const [rows]=await pool.execute('SELECT * FROM cms_inquiries'+where+' ORDER BY id DESC LIMIT 26 OFFSET '+offset,values);
    res.json({rows:rows.slice(0,25),more:rows.length>25});
  });
  router.patch('/admin/inquiries/:id',requireAuth,requireAdmin,async(req,res)=>{
    if(!['new','contacted','scheduled','closed','spam'].includes(req.body.status)||!/^\d+$/.test(req.params.id))
      return res.status(400).json({error:'Invalid request status.'});
    const [r]=await pool.execute('UPDATE cms_inquiries SET status=?,note=? WHERE id=?',[req.body.status,field(req.body.note,2000),req.params.id]);
    if(!r.affectedRows) return res.status(404).json({error:'Request not found.'});
    res.json({ok:true});
  });
  router.get('/admin/activity',requireAuth,requireAdmin,async(_req,res)=>{
    const [rows]=await pool.query('SELECT * FROM cms_activity ORDER BY id DESC LIMIT 150');
    res.json({rows});
  });
}
