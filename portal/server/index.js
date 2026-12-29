import { passwordAction } from './password.js';
import { customerAction } from './customer.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHmac, randomUUID } from 'node:crypto';
import { pool } from '../../server/db.js';

const portalSecret = createHmac('sha256', process.env.JWT_SECRET).update('portal-v1').digest();

function respond(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

function fail(res, error, status = 400) {
  return res.status(status).json({ success: false, error });
}

function readJson(value, fallback = {}) {
  if (value == null || value === '') return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch (error) {
    if (error instanceof SyntaxError) return fallback;
    throw error;
  }
}

function mapCustomer(row) {
  if (!row) return null;
  return {
    ...row,
    shirt: readJson(row.shirt),
    trouser: readJson(row.trouser),
    bodyStats: readJson(row.bodyStats),
  };
}

function dbPayment(value) { return value === 'Unpaid' ? 'Pending' : value === 'Bank Transfer' ? 'Bank' : value; }

function mapOrder(row) {
  if (!row) return null;
  return {
    ...row,
    customerId: row.customerId ?? row.customer_id,
    customerName: row.customerName ?? row.customer_name,
    dressType: row.dressType ?? row.dress_type,
    dueDate: row.dueDate ?? row.due_date,
    paymentStatus: row.paymentStatus === 'Pending' ? 'Unpaid' : row.paymentStatus,
    paymentMethod: row.paymentMethod ?? row.payment_method,
    advanceAmount: row.advanceAmount ?? row.advance_amount,
    paidAmount: row.paidAmount ?? row.paid_amount,
    designSnapshot: readJson(row.designSnapshot ?? row.design_snapshot),
    staffId: row.staffId ?? row.staff_id,
    stitchingCost: row.stitchingCost ?? row.stitching_cost,
    createdByUserId: row.createdByUserId ?? row.created_by_user_id,
    createdAt: row.createdAt ?? row.created_at,
    updatedAt: row.updatedAt ?? row.updated_at,
  };
}

function tokenFor(user, role) {
  const tokenData = {
    userId: String(user.id),
    userName: user.name,
    userEmail: user.email || '',
    email: user.email || '',
    role,
    adminRole: user.adminRole,
  };
  const accessToken = jwt.sign(tokenData, portalSecret, { expiresIn: '7d' });
  const refreshToken = jwt.sign({ ...tokenData, tokenType: 'refresh' }, portalSecret, { expiresIn: '30d' });
  return { accessToken, refreshToken, user: tokenData };
}

function currentToken(req) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    const token = jwt.verify(match[1], portalSecret);
    return typeof token === 'object' && token ? token : null;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) return null;
    throw error;
  }
}

function requireRole(req, role) {
  const token = currentToken(req);
  if (!token || token.role !== role || token.tokenType === 'refresh') return null;
  return token;
}

function adminRequired(req, res) {
  const user = requireRole(req, 'admin');
  if (!user) fail(res, 'Unauthorized: Admin access required', 401);
  return user;
}

function userRequired(req, res) {
  const user = requireRole(req, 'user');
  if (!user) fail(res, 'Unauthorized: User access required', 401);
  return user;
}

async function saveOrder(order) {
  const id = String(order.id || randomUUID());
  const fields = [
    order.customerId || order.customer_id || '',
    order.customerName || order.customer_name || '',
    order.category || 'Stitching',
    order.dressType || order.dress_type || '',
    order.status || 'Pending',
    order.description || '',
    Number(order.price || 0),
    order.dueDate || order.due_date || '',
    dbPayment(order.paymentStatus || order.payment_status || 'Unpaid'),
    dbPayment(order.paymentMethod || order.payment_method || null),
    Number(order.advanceAmount ?? order.advance_amount ?? 0),
    Number(order.paidAmount ?? order.paid_amount ?? 0),
    JSON.stringify(order.designSnapshot || order.design_snapshot || {}),
    order.staffId || order.staff_id || null,
    Number(order.stitchingCost ?? order.stitching_cost ?? 0),
  ];
  const now = Date.now();
  const [existing] = await pool.execute('SELECT id FROM orders WHERE id = ?', [id]);
  if (existing.length) {
    await pool.execute(
      'UPDATE orders SET customerId=?, customerName=?, category=?, dressType=?, status=?, description=?, price=?, dueDate=?, paymentStatus=?, paymentMethod=?, advanceAmount=?, paidAmount=?, designSnapshot=?, staffId=?, stitchingCost=?, updatedAt=? WHERE id=?',
      [...fields, now, id],
    );
  } else {
    await pool.execute(
      'INSERT INTO orders (id, customerId, customerName, category, dressType, status, description, price, dueDate, paymentStatus, paymentMethod, advanceAmount, paidAmount, designSnapshot, staffId, stitchingCost, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, ...fields, now, now],
    );
  }
  return id;
}

export default async function handleAction(req, res) {
  const action = String(req.query.action || '');
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const id = String(req.query.id || body.id || '');

  try {
    switch (action) {
      case 'forgotPassword':
      case 'verifyResetToken':
      case 'resetPassword':
        return await passwordAction(action,body,data=>respond(res,data),(msg,status)=>fail(res,msg,status));
      case 'test':
        await pool.query('SELECT 1');
        return respond(res, { message: 'API and database connection are working' });

      case 'adminLogin': {
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const [admins] = await pool.execute(
          'SELECT id, name, email, role, password_hash FROM admins WHERE email = ? LIMIT 1',
          [email],
        );
        if (!admins.length || !(await bcrypt.compare(password, admins[0].password_hash))) {
          return fail(res, 'Invalid credentials', 401);
        }
        const session = tokenFor(
          { id: admins[0].id, name: admins[0].name, email: admins[0].email, adminRole: admins[0].role },
          'admin',
        );
        return respond(res, session);
      }

      case 'adminLogout':
      case 'userLogout':
        return respond(res, { message: 'Logged out successfully' });

      case 'checkAuth': {
        const user = requireRole(req, 'admin');
        return respond(res, { authenticated: Boolean(user), ...(user ? { user } : {}) });
      }

      case 'getAllAdmins': {
        if (!adminRequired(req, res)) return;
        const [admins] = await pool.query(
          'SELECT id, name, email, role, created_at FROM admins ORDER BY created_at DESC',
        );
        return respond(res, admins);
      }

      case 'createAdmin': {
        const actor = adminRequired(req, res);
        if (!actor) return;
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const role = body.role === 'super_admin' && actor.adminRole === 'super_admin' ? 'super_admin' : 'admin';
        if (name.length < 2 || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return fail(res, 'Enter a valid admin name and email address.');
        }
        if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
          return fail(res, 'Admin password must be 12 to 72 UTF-8 bytes long.');
        }
        const passwordHash = await bcrypt.hash(password, 12);
        const [result] = await pool.execute(
          'INSERT INTO admins (name, email, role, password_hash) VALUES (?, ?, ?, ?)',
          [name, email, role, passwordHash],
        );
        return respond(res, { id: result.insertId }, 201);
      }

      case 'deleteAdmin': {
        const actor = adminRequired(req, res);
        if (!actor) return;
        const adminId = Number(req.query.id || body.id);
        if (!Number.isInteger(adminId) || adminId < 1) return fail(res, 'Admin ID required.');
        if (String(actor.userId) === String(adminId)) return fail(res, 'You cannot delete the account currently in use.');
        const [target] = await pool.execute('SELECT id, role FROM admins WHERE id = ?', [adminId]);
        if (!target.length) return fail(res, 'Admin not found.', 404);
        if (target[0].role === 'super_admin' && actor.adminRole !== 'super_admin') {
          return fail(res, 'Only a super admin can remove another super admin.', 403);
        }
        if (target[0].role === 'super_admin') {
          const [count] = await pool.query("SELECT COUNT(*) AS count FROM admins WHERE role = 'super_admin'");
          if (Number(count[0].count) <= 1) return fail(res, 'At least one super admin must remain.');
        }
        await pool.execute('DELETE FROM admins WHERE id = ?', [adminId]);
        return respond(res, { id: adminId });
      }

      case 'getUsers': {
        if (!adminRequired(req, res)) return;
        const [users] = await pool.query(
          'SELECT id, name, email, phone, city, created_at AS createdAt FROM users ORDER BY created_at DESC',
        );
        return respond(res, { users });
      }

      case 'checkUserAuth': {
        const user = requireRole(req, 'user');
        return respond(res, { authenticated: Boolean(user), ...(user ? { user } : {}) });
      }

      case 'getCustomers':
      case 'getAllCustomers': {
        if (!adminRequired(req, res)) return;
        const [rows] = await pool.query('SELECT * FROM customers ORDER BY createdAt DESC');
        return respond(res, rows.map(mapCustomer));
      }

      case 'getCustomer': {
        if (!adminRequired(req, res)) return;
        if (!id) return fail(res, 'Customer ID required');
        const [rows] = await pool.execute('SELECT * FROM customers WHERE id = ?', [id]);
        if (!rows.length) return fail(res, 'Customer not found', 404);
        return respond(res, mapCustomer(rows[0]));
      }

      case 'saveCustomer': {
        if (!adminRequired(req, res)) return;
        const customerId = String(body.id || randomUUID());
        const now = Date.now();
        const values = [
          String(body.name || ''),
          String(body.phone || ''),
          String(body.address || ''),
          String(body.fittingPreference || 'Regular'),
          JSON.stringify(body.shirt || {}),
          JSON.stringify(body.trouser || {}),
          JSON.stringify(body.bodyStats || {}),
          String(body.notes || ''),
          String(body.instructions || ''),
        ];
        const [rows] = await pool.execute('SELECT id FROM customers WHERE id = ?', [customerId]);
        if (rows.length) {
          await pool.execute(
            'UPDATE customers SET name=?, phone=?, address=?, fittingPreference=?, shirt=?, trouser=?, bodyStats=?, notes=?, instructions=?, updatedAt=? WHERE id=?',
            [...values, now, customerId],
          );
        } else {
          await pool.execute(
            'INSERT INTO customers (id, name, phone, address, fittingPreference, shirt, trouser, bodyStats, notes, instructions, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [customerId, ...values, now, now],
          );
        }
        return respond(res, { id: customerId });
      }

      case 'deleteCustomer': {
        if (!adminRequired(req, res)) return;
        const customerId = String(req.query.id || body.id || '');
        if (!customerId) return fail(res, 'Customer ID required');
        await pool.execute('DELETE FROM customers WHERE id = ?', [customerId]);
        return respond(res, { id: customerId });
      }

      case 'getOrders':
      case 'getAllOrders': {
        if (!adminRequired(req, res)) return;
        const [rows] = await pool.query('SELECT * FROM orders ORDER BY createdAt DESC');
        return respond(res, rows.map(mapOrder));
      }

      case 'getOrder': {
        if (!adminRequired(req, res)) return;
        if (!id) return fail(res, 'Order ID required');
        const [rows] = await pool.execute('SELECT * FROM orders WHERE id = ?', [id]);
        if (!rows.length) return fail(res, 'Order not found', 404);
        return respond(res, mapOrder(rows[0]));
      }

      case 'getOrdersByCustomer': {
        if (!adminRequired(req, res)) return;
        const customerId = String(req.query.customerId || '');
        const [rows] = await pool.execute(
          'SELECT * FROM orders WHERE customerId = ? ORDER BY createdAt DESC',
          [customerId],
        );
        return respond(res, rows.map(mapOrder));
      }

      case 'saveOrder': {
        if (!adminRequired(req, res)) return;
        return respond(res, { id: await saveOrder(body) });
      }

      case 'updateOrder': {
        if (!adminRequired(req, res)) return;
        const orderId = String(body.id || req.query.id || '');
        if (!orderId) return fail(res, 'Order ID required');
        const fields = {
          status: 'status',
          paymentStatus: 'paymentStatus',
          paymentMethod: 'paymentMethod',
          advanceAmount: 'advanceAmount',
          paidAmount: 'paidAmount',
          staffId: 'staffId',
          stitchingCost: 'stitchingCost',
          dueDate: 'dueDate',
        };
        const updates = [];
        const values = [];
        for (const [input, column] of Object.entries(fields)) {
          if (Object.hasOwn(body, input)) {
            updates.push(`${column} = ?`);
            values.push(input.startsWith('payment') ? dbPayment(body[input]) : body[input]);
          }
        }
        if (updates.length) {
          updates.push('updatedAt = ?');
          await pool.execute(
            `UPDATE orders SET ${updates.join(', ')} WHERE id = ?`,
            [...values, Date.now(), orderId],
          );
        }
        return respond(res, { id: orderId });
      }

      case 'deleteOrder': {
        if (!adminRequired(req, res)) return;
        const orderId = String(req.query.id || body.id || '');
        if (!orderId) return fail(res, 'Order ID required');
        await pool.execute('DELETE FROM orders WHERE id = ?', [orderId]);
        return respond(res, { id: orderId });
      }

      case 'getStaff':
      case 'getAllStaff': {
        if (!adminRequired(req, res)) return;
        const [staff] = await pool.query('SELECT * FROM staff ORDER BY joinedAt DESC');
        return respond(res, staff);
      }

      case 'saveStaff': {
        if (!adminRequired(req, res)) return;
        const staffId = String(body.id || randomUUID());
        const name = String(body.name || '').trim();
        if (name.length < 2 || name.length > 255) return fail(res, 'Enter a valid staff name.');
        await pool.execute(
          'INSERT INTO staff (id, name, phone, role, salaryType, currentBalance, joinedAt) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), phone=VALUES(phone), role=VALUES(role), salaryType=VALUES(salaryType), currentBalance=VALUES(currentBalance)',
          [
            staffId,
            name,
            String(body.phone || ''),
            String(body.role || 'Tailor'),
            String(body.salaryType || 'Monthly'),
            Number(body.currentBalance || 0),
            Number(body.joinedAt || Date.now()),
          ],
        );
        return respond(res, { id: staffId });
      }

      case 'deleteStaff': {
        if (!adminRequired(req, res)) return;
        const staffId = String(req.query.id || body.id || '');
        if (!staffId) return fail(res, 'Staff ID required.');
        await pool.execute('DELETE FROM staff WHERE id = ?', [staffId]);
        return respond(res, { id: staffId });
      }

      case 'getStaffTransactions': {
        if (!adminRequired(req, res)) return;
        const [transactions] = await pool.query('SELECT * FROM staff_transactions ORDER BY date DESC');
        return respond(res, transactions);
      }

      case 'saveStaffTransaction': {
        if (!adminRequired(req, res)) return;
        const transactionId = String(body.id || randomUUID());
        const amount = Number(body.amount);
        if (!Number.isFinite(amount) || amount < 0) return fail(res, 'Transaction amount must be a non-negative number.');
        await pool.execute(
          'INSERT INTO staff_transactions (id, staffId, type, amount, description, date, relatedOrderId) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE staffId=VALUES(staffId), type=VALUES(type), amount=VALUES(amount), description=VALUES(description), date=VALUES(date)',
          [
            transactionId,
            String(body.staffId || ''),
            String(body.type || ''),
            amount,
            String(body.description || ''),
            Number(body.date || Date.now()),
            body.relatedOrderId || null,
          ],
        );
        return respond(res, { id: transactionId });
      }

      case 'getAllExpenses': {
        if (!adminRequired(req, res)) return;
        const [expenses] = await pool.query('SELECT id, category, description, amount, date, created_at AS createdAt FROM expenses ORDER BY date DESC');
        return respond(res, { expenses });
      }

      case 'saveExpense':
      case 'updateExpense': {
        if (!adminRequired(req, res)) return;
        const expenseId = String(body.id || randomUUID());
        const amount = Number(body.amount);
        if (!Number.isFinite(amount) || amount < 0) return fail(res, 'Expense amount must be a non-negative number.');
        const [existing] = await pool.execute('SELECT id FROM expenses WHERE id = ?', [expenseId]);
        if (existing.length) {
          await pool.execute(
            'UPDATE expenses SET category=?, description=?, amount=?, date=? WHERE id=?',
            [String(body.category || ''), String(body.description || ''), amount, Number(body.date || Date.now()), expenseId],
          );
        } else {
          await pool.execute(
            'INSERT INTO expenses (id, category, description, amount, date, created_at) VALUES (?, ?, ?, ?, ?, ?)',
            [expenseId, String(body.category || ''), String(body.description || ''), amount, Number(body.date || Date.now()), Date.now()],
          );
        }
        return respond(res, { id: expenseId });
      }

      case 'deleteExpense': {
        if (!adminRequired(req, res)) return;
        const expenseId = String(req.query.id || body.id || '');
        if (!expenseId) return fail(res, 'Expense ID required.');
        await pool.execute('DELETE FROM expenses WHERE id = ?', [expenseId]);
        return respond(res, { id: expenseId });
      }

      case 'userRegister': {
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return fail(res, 'Enter a valid name and email address.');
        }
        if (password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
          return fail(res, 'Password must be at least 10 characters and no more than 72 UTF-8 bytes.');
        }
        const passwordHash = await bcrypt.hash(password, 12);
        const userId = randomUUID();
        const now = Date.now();
        try {
          await pool.execute(
            'INSERT INTO users (id, name, email, phone, city, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [userId, name, email, String(body.phone || ''), String(body.city || ''), passwordHash, now, now],
          );
        } catch (error) {
          if (error.code === 'ER_DUP_ENTRY') return fail(res, 'Email already registered', 409);
          throw error;
        }
        return respond(res, { userId, message: 'Registration successful' }, 201);
      }

      case 'userLogin': {
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const [rows] = await pool.execute(
          'SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1',
          [email],
        );
        const account = rows[0];
        if (!account || !(await bcrypt.compare(password, account.password_hash))) {
          return fail(res, 'Invalid email or password', 401);
        }
        return respond(res, tokenFor(account, 'user'));
      }

      case 'refreshToken': {
        const refreshToken = String(body.refreshToken || '');
        try {
          const token = jwt.verify(refreshToken, portalSecret);
          if (typeof token !== 'object' || token.tokenType !== 'refresh' || !['admin', 'user'].includes(token.role)) {
            return fail(res, 'Invalid refresh token.', 401);
          }
          const accessToken = jwt.sign(
            { userId: token.userId, userName: token.userName, userEmail: token.userEmail, email: token.email, role: token.role, adminRole: token.adminRole },
            portalSecret,
            { expiresIn: '7d' },
          );
          return respond(res, { accessToken });
        } catch (error) {
          if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
            return fail(res, 'Invalid or expired refresh token.', 401);
          }
          throw error;
        }
      }

      case 'getUserDashboard':
      case 'getUserDashboardStats': {
        const user = userRequired(req, res);
        if (!user) return;
        const [orders] = await pool.execute(
          'SELECT status FROM orders WHERE created_by_user_id = ? ORDER BY createdAt DESC',
          [user.userId],
        );
        const [measurementCount] = await pool.execute(
          `SELECT COUNT(*) AS count, (SELECT COUNT(*) FROM designs WHERE user_id=?) uploads, (SELECT COUNT(*) FROM saved_designs WHERE user_id=?) saves FROM saved_measurements WHERE user_id = ?`,
          [user.userId,user.userId,user.userId],
        );
        const activeOrdersCount = orders.filter((order) => !['Delivered', 'Cancelled'].includes(order.status)).length;
        const completedOrdersCount = orders.filter((order) => order.status === 'Delivered').length;
        return respond(res, {
          stats: {
            activeOrdersCount,
            completedOrdersCount,
            savedMeasurementsCount: Number(measurementCount[0]?.count || 0),
            uploadedDesignsCount: Number(measurementCount[0].uploads),
            savedDesignsCount: Number(measurementCount[0].saves),
            latestOrderStatus: orders[0]?.status || null,
          },
        });
      }

      default:
        const actor = userRequired(req, res);
        if (!actor) return;
        return await customerAction({ action, body, query: req.query, actor, mapOrder,
          ok: data => respond(res, data), fail: (message,status) => fail(res,message,status) });
    }
  } catch (error) {
    console.error(`CRM API action "${action}" failed.`, error.code);
    if (error.code === 'ER_DUP_ENTRY') return fail(res, 'A record with the same unique value already exists.', 409);
    return fail(res, 'The CRM API could not complete the request.', 500);
  }
}

