import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID,createHmac} from 'node:crypto';
import {once} from 'node:events';
import bcrypt from 'bcryptjs';
import {ensureCms} from './cmsSchema.js';

test('CMS authentication, publishing and request workflow',async t=>{
  assert.equal(process.env.NODE_ENV,'test');
  assert.equal(process.env.DB_HOST,'127.0.0.1');
  assert.match(process.env.DB_NAME,/^sd_local(_live)?$/);
  const {app}=await import('./index.js');
  const {pool}=await import('./db.js');
  await ensureCms(pool);
  const server=app.listen(0,'127.0.0.1');
  t.after(async()=>{server.close();await pool.end();});
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const slug='cms-'+randomUUID();
  const email=slug+'@example.test', password=randomUUID();
  await pool.execute('INSERT INTO shop_admins (name,email,password_hash) VALUES (?,?,?)',['Local admin',email,await bcrypt.hash(password,10)]);
  let cookie='';
  async function request(path,method='GET',body,status=200) {
    const r=await fetch(base+'/api/'+path,{method,headers:{cookie,'content-type':'application/json'},body:JSON.stringify(body)});
    const json=await r.json();
    assert.equal(r.status,status,path+' '+(json.error||r.status));
    if(path==='auth/login')cookie=r.headers.get('set-cookie').split(';')[0];
    return json;
  }
  await request('admin/inquiries','GET',undefined,401);
  await request('admin/activity','GET',undefined,401);
  await request('inquiries','POST',{},400);
  for(const kind of ['contact','home','shop']){
    const {id}=await (await fetch(base+'/app/signup-captcha')).json();
    await pool.execute('UPDATE signup_challenges SET solution=? WHERE id=?',
      [createHmac('sha256',process.env.JWT_SECRET).update('signup:'+id+':ABC346').digest(),id]);
    const result=await request('inquiries','POST',{kind,fullName:'Test contact',phone:'03001234567',email,
      serviceType:'Stitching',timeSlot:'Morning',pickupAddress:'Test road',designNotes:'Test message',captchaId:id,captchaAnswer:'ABC346'},201);
    assert.ok(result.reference);
  }
  await request('auth/login','POST',{email,password,adminOnly:true});
  const {rows}=await request('admin/inquiries?q='+slug);
  assert.equal(rows.length,3);
  await request('admin/inquiries/'+rows[0].id,'PATCH',{status:'contacted',note:'Callback'});
  assert.equal((await request('admin/inquiries?q='+slug+'&status=contacted')).rows[0].note,'Callback');
  const media=await request('admin/media');
  assert.ok(media.website.includes('/dress-blue-silk.png'));
  const details={options:['custom','rtw','rts'],faqs:[{question:'Can I customise?',answer:'Yes'}],metaTitle:'Sample & title',material:'Cotton',metaDescription:'Test <value>',tags:'ideas'};
  const product={images:media.website.slice(0,2),name:'Test product',description:'Safe </script> text',price:1500,stock:2,active:true,sku:slug,slug,details};
  const article={title:'Test blog',excerpt:'Example',body:'Content',slug,details,status:'draft'};
  const p=await request('admin/products','POST',product,201);
  const b=await request('admin/blog','POST',article,201);
  assert.equal((await fetch(base+'/blog/'+slug)).status,404);
  await request('admin/blog/'+b.post.id,'PUT',{...article,status:'published'});
  await request('admin/products/'+p.product.id,'PUT',{...product,details:JSON.stringify(details),price:1700});
  for(const kind of ['shop','blog']){
    const html=await (await fetch(base+'/'+kind+'/'+slug)).text();
    assert.ok(html.includes('<title>Sample &amp; title</title>'));
    const schema=JSON.parse(html.match(/<script id="cms-schema"[^>]*>(.*?)<\/script>/s)[1]);
    assert.equal(schema['@type'],kind==='shop'?'Product':'BlogPosting');
    if(kind==='shop')assert.equal(schema.offers.price,1700);
    else assert.ok(schema.datePublished);
  }
  assert.ok((await (await fetch(base+'/sitemap.xml')).text()).includes('/shop/'+slug));
  assert.ok((await request('admin/activity')).rows.some(r=>r.actor===email));
  const saved=await request('products/'+slug);
  const meta=typeof saved.product.details==='string'?JSON.parse(saved.product.details):saved.product.details;
  assert.equal(meta.faqs[0].answer,'Yes');
  assert.equal(meta.options.length,3);
  const adminCookie=cookie;
  const customerEmail='buyer-'+email;
  await pool.execute('INSERT INTO users (id,name,email,phone,password_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',[randomUUID(),'Buyer',customerEmail,'03001234567',await bcrypt.hash(password,10),Date.now(),Date.now()]);
  await request('auth/login','POST',{email:customerEmail,password});
  const buyerCookie=cookie;
  const checkout={items:[{productId:p.product.id,quantity:1}],phone:'03001234567',address:'12 Sample Street',city:'Lahore',paymentStatus:'paid'};
  await request('orders','POST',{...checkout,paymentMethod:'bogus'},400);
  for(const paymentMethod of ['cod','bank_transfer']){
    const {order}=await request('orders','POST',{...checkout,paymentMethod},201);
    assert.equal(order.subtotal,1700);
    const row=(await request('orders')).orders.find(r=>r.id===order.id);
    assert.equal(row.paymentMethod,paymentMethod);
    assert.equal(row.paymentStatus,'unpaid');
    const paymentPath='admin/orders/'+row.id+'/payment';
    await request(paymentPath,'PATCH',{paymentStatus:'paid'},403);
    cookie=adminCookie;
    await request(paymentPath,'PATCH',{paymentStatus:'paid'});
    cookie=buyerCookie;
    assert.equal((await request('orders')).orders.find(r=>r.id===row.id).paymentStatus,'paid');
  }
  assert.equal(Number((await request('products/'+slug)).product.stock),0);
  cookie=adminCookie;
  await request('auth/logout','POST',{});
  await request('admin/inquiries','GET',undefined,401);
});
