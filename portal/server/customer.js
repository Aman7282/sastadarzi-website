import { randomUUID } from 'node:crypto';
import { pool } from '../../server/db.js';
import { designs } from './designs.js';

export async function customerAction(ctx) {
  const { action, body, query, actor, mapOrder, ok, fail } = ctx;
  const uid = actor.userId;
  const id = String(query.id || query.orderId || query.order_id || body.id || '');
  const now = Date.now();
  const missing = () => fail('Record not found', 404);
  switch (action) {
    case 'getUserProfile':
    case 'updateUserProfile': {
      if (action === 'updateUserProfile') {
        const name = String(body.name || '').trim();
        if (!name) return fail('Name required');
        await pool.execute('UPDATE users SET name=?, phone=?, city=?, updated_at=? WHERE id=?',
          [name,String(body.phone || ''),String(body.city || ''),now,uid]);
      }
      const [[user]] = await pool.execute('SELECT id,name,email,phone,city,created_at AS createdAt FROM users WHERE id=?',[uid]);
      return user ? ok({user}) : missing();
    }
    case 'getSavedMeasurements':
    case 'getSavedMeasurement': {
      const one = action === 'getSavedMeasurement';
      const [rows] = await pool.execute(`SELECT id,user_id userId,label,shirt_data shirt,trouser_data trouser,is_default isDefault,
        created_at createdAt,updated_at updatedAt FROM saved_measurements WHERE user_id=?
        ${one ? 'AND id=?' : ''} ORDER BY is_default DESC,updated_at DESC`,one?[uid,id]:[uid]);
      const measurements = rows.map(row => ({...row,isDefault:!!row.isDefault,
        shirt:JSON.parse(row.shirt || '{}'),trouser:JSON.parse(row.trouser || '{}')}));
      if (one) return measurements.length ? ok({measurement:measurements[0]}) : missing();
      return ok({measurements});
    }
    case 'deleteMeasurement':
      await pool.execute('DELETE FROM saved_measurements WHERE user_id=? AND id=?',[uid,id]);
      return ok({id});
    case 'setDefaultMeasurement':
    case 'saveMeasurement': {
      const db = await pool.getConnection();
      try {
        await db.beginTransaction();
        await db.execute('SELECT id FROM users WHERE id=? FOR UPDATE',[uid]);
        const key = id || randomUUID();
        const [[old]] = await db.execute('SELECT * FROM saved_measurements WHERE user_id=? AND id=?',[uid,key]);
        if (!old && (id || action === 'setDefaultMeasurement')) {
          await db.rollback();
          return missing();
        }
        const makeDefault = action === 'setDefaultMeasurement' || Boolean(body.isDefault ?? old?.is_default);
        if (makeDefault) await db.execute('UPDATE saved_measurements SET is_default=0 WHERE user_id=?',[uid]);
        const fields = [body.label ?? old?.label ?? 'My measurements',
          JSON.stringify(body.shirt) ?? old?.shirt_data ?? '{}',JSON.stringify(body.trouser) ?? old?.trouser_data ?? '{}',
          Number(makeDefault),now,uid,key];
        if (old) await db.execute('UPDATE saved_measurements SET label=?,shirt_data=?,trouser_data=?,is_default=?,updated_at=? WHERE user_id=? AND id=?',fields);
        else await db.execute('INSERT INTO saved_measurements (label,shirt_data,trouser_data,is_default,updated_at,user_id,id,created_at) VALUES (?,?,?,?,?,?,?,?)',[...fields,now]);
        await db.commit();
        return ok({id:key});
      } catch (e) {
        await db.rollback();
        throw e;
      } finally { db.release(); }
    }
    case 'getUserOrders':
    case 'getUserOrderById':
    case 'getUserOrderDetail': {
      const list = action === 'getUserOrders';
      const [rows] = await pool.execute(`SELECT * FROM orders WHERE created_by_user_id=?
        ${list?'':'AND id=?'} ORDER BY createdAt DESC`,list?[uid]:[uid,id]);
      const orders = rows.map(row => {
        const order = mapOrder(row);
        delete order.stitchingCost;
        delete order.stitchingCost;
        return order;
      });
      if (list) return ok({orders});
      return orders.length ? ok({order:orders[0]}) : missing();
    }
    case 'createDraftOrder':
    case 'createUserOrder': {
      const key = randomUUID();
      const snapshot = JSON.stringify({designId:body.designId || body.design_id,measurementId:body.measurementId});
      await pool.execute(`INSERT INTO orders (id,customerId,customerName,category,dressType,status,description,
        dueDate,designSnapshot,created_by_user_id,order_source,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [key,uid,actor.userName,body.category || 'Stitching',body.dressType || '',
          action === 'createDraftOrder'?'Draft':'Pending',body.description || '',body.dueDate || '',snapshot,uid,"user",now,now]);
      return ok({id:key});
    }
    case 'cancelUserOrder':
    case 'updateUserOrder': {
      const cancel = action === 'cancelUserOrder';
      const [result] = await pool.execute(`UPDATE orders SET status=?,description=COALESCE(?,description),
        dressType=COALESCE(?,dressType),updatedAt=? WHERE id=? AND created_by_user_id=? AND status IN ('Draft','Pending')`,
        [cancel?'Cancelled':'Pending',body.description ?? null,body.dressType ?? null,now,id,uid]);
      return result.affectedRows ? ok({id}) : missing();
    }
    default: return designs(ctx);
  }
}
