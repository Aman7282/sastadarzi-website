import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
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
  async function register(){
    const account = {email:randomUUID()+'@example.test',name:'Test Customer',password:randomUUID()};
    await call('/api/auth/register',account,201);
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
