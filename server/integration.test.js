import assert from 'node:assert/strict';
import { randomUUID, createHmac } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';

test('shared website and portal', async t => {
  assert.equal(process.env.NODE_ENV,'test');
  assert.equal(process.env.DB_HOST,'127.0.0.1');
  assert.match(process.env.DB_NAME,/^sd_local(_live)?$/);
  const {app} = await import('./index.js');
  const {pool} = await import('./db.js');
  const server = app.listen(0,'127.0.0.1');
  t.after(async () => {server.close(); await pool.end()});
  await once(server,'listening');
  const base = 'http://127.0.0.1:'+server.address().port;
  for (const [path,match] of [['/',/\/assets\//],['/app/user/login',/\/app\/assets\//]]) {
    assert.match(await (await fetch(base+path)).text(), match);
  }
  let token;
  async function call(action,body={},status=200) {
    const response = await fetch(base+(action.startsWith('/')?action:'/app/api?action='+action),{
      method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
      body:JSON.stringify(body)
    });
    const json = await response.json();
    assert.equal(response.status,status,action+' '+(json.error||response.status));
    return json.data || json;
  }
  await call('getAllCustomers',{},401);
  async function challenge(expired=false) {
    const res=await fetch(base+'/app/signup-captcha');
    assert.equal(res.status,200);
    const {id,image}=await res.json();
    assert.match(image,/^data:image\/svg\+xml;base64,/);
    const answer='ABC346';
    const solution=createHmac('sha256',process.env.JWT_SECRET).update('signup:'+id+':'+answer).digest();
    await pool.execute('UPDATE signup_challenges SET solution=?,expires=? WHERE id=?',[solution,Date.now()+(expired?-1:60000),id]);
    return {captchaId:id,captchaAnswer:answer.toLowerCase()};
  }
  const fake={email:randomUUID()+'@example.test',name:'Test Customer',password:randomUUID()};
  await call('userRegister',fake,400);
  await call('/api/auth/register',fake,400);
  const wrong=await challenge();
  await call('userRegister',{...fake,...wrong,captchaAnswer:'000000'},400);
  await call('/api/auth/register',{...fake,...wrong},400);
  await call('userRegister',{...fake,...await challenge(true)},400);
  const success=await challenge();
  await call('userRegister',{...fake,...success},201);
  await call('/api/auth/register',{...fake,...success},400);
  async function register(){
    const account = {email:randomUUID()+'@example.test',name:'Test Customer',password:randomUUID()};
    await call('/api/auth/register',{...account,...await challenge()},201);
    token = (await call('userLogin',account)).accessToken;
    assert.ok(token);
  }
  await register();
  await call('getAllCustomers',{},401);
  const m = await call('saveMeasurement',{label:'Test',shirt:{neck:15},isDefault:true});
  assert.equal((await call('getSavedMeasurements')).measurements[0].shirt.neck,15);
  const order = await call('createUserOrder',{price:300,status:'Delivered'});
  assert.equal((await call('getUserOrders')).orders[0].status,'Pending');
  const d = await call('uploadDesign',{title:'Test',imageUrl:'data:image/png;base64,YQ==',visibility:'Private'});
  await call('toggleSaveDesign&designId='+d.id);
  assert.equal((await call('getUserDashboardStats')).stats.savedDesignsCount,1);
  await register();
  await call('getSavedMeasurement&id='+m.id,{},404);
  await call('getDesignDetail&id='+d.id,{},404);
  await call('getUserOrderDetail&orderId='+order.id,{},404);
  await call('cancelUserOrder&orderId='+order.id,{},404);
});
