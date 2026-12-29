import { randomUUID } from 'node:crypto';
import { pool } from '../../server/db.js';

export async function designs({action,body,query,actor,ok,fail}) {
  const uid = actor.userId;
  const id = String(query.id || query.designId || '');
  const missing = () => fail('Design not found',404);
  const visibility = body.visibility === 'Public' ? 'Public' : 'Private';
  if (action === 'uploadDesign') {
    if (!body.title || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.imageUrl)) return fail('Choose a JPEG, PNG or WebP image and title');
    const key = randomUUID();
    await pool.execute('INSERT INTO designs (id,user_id,user_name,title,category,description,image_url,visibility,tags,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [key,uid,actor.userName,body.title,body.category || 'Other',body.description || '',body.imageUrl,visibility,JSON.stringify(body.tags || []),Date.now(),Date.now()]);
    return ok({id:key});
  }
  if (action === 'deleteDesignComment') {
    await pool.execute('DELETE FROM design_comments WHERE user_id=? AND id=?',[uid,String(query.commentId)]);
    return ok({});
  }
  if (action === 'deleteDesign') {
    await pool.execute('DELETE FROM designs WHERE user_id=? AND id=?',[uid,id]);
    return ok({id});
  }
  if (action === 'updateDesign') {
    await pool.execute(`UPDATE designs SET title=COALESCE(?,title),description=COALESCE(?,description),
      category=COALESCE(?,category),visibility=COALESCE(?,visibility) WHERE user_id=? AND id=?`,
      [body.title ?? null,body.description ?? null,body.category ?? null,body.visibility ? visibility : null,uid,id]);
    return ok({id});
  }
  const access = "(d.user_id=? OR (d.visibility='Public' AND d.approval_status='Approved'))";
  if (['toggleLikeDesign','toggleSaveDesign','addDesignComment'].includes(action)) {
    const [[found]] = await pool.execute('SELECT id FROM designs d WHERE d.id=? AND '+access,[id,uid]);
    if (!found) return missing();
    if (action === 'addDesignComment') {
      const comment = String(body.comment || '').trim();
      if (!comment || comment.length>2000) return fail('Enter a comment of up to 2000 characters');
      const key = randomUUID();
      await pool.execute('INSERT INTO design_comments (id,design_id,user_id,user_name,comment,created_at) VALUES (?,?,?,?,?,?)',[key,id,uid,actor.userName,comment,Date.now()]);
      return ok({id:key});
    }
    const kind = action === 'toggleLikeDesign' ? 'liked':'saved';
    const table = kind === 'liked' ? 'design_likes' : 'saved_designs';
    const [deleted] = await pool.execute('DELETE FROM '+table+' WHERE design_id=? AND user_id=?',[id,uid]);
    if (!deleted.affectedRows) await pool.execute('INSERT INTO '+table+' (design_id,user_id,created_at) VALUES (?,?,?)',[id,uid,Date.now()]);
    return ok({[kind]:!deleted.affectedRows});
  }
  const filters = new Map([
    ['getAllDesigns',["(d.visibility='Public' AND d.approval_status='Approved')"]],
    ['getUserDesigns',['d.user_id=?',uid]],
    ['getDesignDetail',['d.id=?',id]],
    ['getLikedDesigns',["liked.user_id IS NOT NULL"]],
    ['getSavedDesigns',["saved.user_id IS NOT NULL"]]
  ]);
  if (!filters.has(action)) return fail('Unknown action',404);
  const [where,...params] = filters.get(action);
  const offset = Math.max(0,parseInt(query.offset,10)||0);
  const limit = Math.max(1,Math.min(50,parseInt(query.limit,10)||20));
  const [rows] = await pool.execute(`SELECT d.id,d.user_id userId,u.name userName,d.title,d.description,COALESCE(NULLIF(d.image_data,''),d.image_url) imageUrl,d.approval_status approvalStatus,
    d.category,d.visibility,d.tags,d.created_at createdAt,liked.user_id IS NOT NULL isLikedByCurrentUser,
    saved.user_id IS NOT NULL isSavedByCurrentUser,
    (SELECT COUNT(*) FROM design_likes WHERE design_id=d.id) likesCount,
    (SELECT COUNT(*) FROM design_comments WHERE design_id=d.id) commentsCount
    FROM designs d JOIN users u ON d.user_id=u.id
    LEFT JOIN design_likes liked ON liked.design_id=d.id AND liked.user_id=?
    LEFT JOIN saved_designs saved ON saved.design_id=d.id AND saved.user_id=?
    WHERE ${access} AND ${where} AND (?='' OR d.category=?) ORDER BY d.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
    [uid,uid,uid,...params,query.category || '',query.category || '']);
  const designs = rows.map(row=>({...row,tags:JSON.parse(row.tags || '[]')}));
  if (action !== 'getDesignDetail') return ok({designs});
  if (!designs.length) return missing();
  const [comments] = await pool.execute(`SELECT c.id,c.user_id userId,u.name userName,c.comment,c.created_at createdAt,c.design_id designId
    FROM design_comments c JOIN users u ON u.id=c.user_id WHERE c.design_id=? ORDER BY c.created_at DESC`,[id]);
  return ok({design:{...designs[0],comments}});
}
