import {cmsRoutes,details} from './cms.js';
import {revokeAdmin} from './auth.js';
import { registerCustomer } from './registration.js';
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { pool, asyncRoute } from './db.js';
import { clearSessionCookie, requireAdmin, requireAuth, setSessionCookie } from './auth.js';

const router = express.Router();
cmsRoutes(router);
const uploadDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), 'uploads');
const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const imageTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/avif', '.avif'],
]);

await mkdir(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => callback(null, `${randomUUID()}${imageTypes.get(file.mimetype) || '.bin'}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!imageTypes.has(file.mimetype)) {
      const error = new Error('Upload a JPG, PNG, WebP, or AVIF image.');
      error.status = 400;
      return callback(error);
    }
    callback(null, true);
  },
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please wait and try again.' },
});

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 200);
}

function parseArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error instanceof SyntaxError) return [];
    throw error;
  }
}

const photoFile = /^[a-z0-9][a-z0-9_.-]*\.(?:jpe?g|png|webp|avif)$/i;
async function listPhotos(directory,prefix) {
  const entries=await readdir(directory,{withFileTypes:true});
  return entries.filter(f=>f.isFile() && photoFile.test(f.name)).map(f=>prefix+f.name).sort();
}
const websitePhotos = new Set(await listPhotos(path.resolve('dist'),'/').catch(error=>{
  if(error.code==='ENOENT')return listPhotos(path.resolve('public'),'/');
  throw error;
}));
router.get('/admin/media',requireAuth,requireAdmin,asyncRoute(async(_req,res)=>{
  const uploads=await listPhotos(uploadDirectory,'/uploads/');
  res.json({website:[...websitePhotos],uploads});
}));
function validProductPhoto(src) {
  if(typeof src!=='string')return false;
  if(websitePhotos.has(src))return true;
  if(src.startsWith('/uploads/'))return photoFile.test(src.slice(9));
  try { return new URL(src).protocol==='https:'; } catch { return false; }
}

function productInput(body) {
  const name = String(body.name || '').trim();
  const sku = String(body.sku || '').trim();
  const description = String(body.description || '').trim();
  const slug = slugify(body.slug || name);
  const price = Number(body.price);
  const stock = Number(body.stock);
  const categoryId = body.categoryId ? Number(body.categoryId) : null;
  if (body.sizes != null && !Array.isArray(body.sizes) && typeof body.sizes !== 'string') {
    throw Object.assign(new Error('Product sizes must be a list.'), { status: 400 });
  }
  if (body.images != null && !Array.isArray(body.images)) {
    throw Object.assign(new Error('Product images must be a list.'), { status: 400 });
  }
  const sizes = Array.isArray(body.sizes)
    ? body.sizes.map((size) => String(size).trim()).filter(Boolean).slice(0, 30)
    : String(body.sizes || '').split(',').map((size) => size.trim()).filter(Boolean).slice(0, 30);
  const images = Array.isArray(body.images) ? body.images : [];

  if (name.length < 2 || name.length > 180) throw Object.assign(new Error('Product name must be 2 to 180 characters.'), { status: 400 });
  if (!slug || slug.length > 200) throw Object.assign(new Error('Enter a valid product URL slug.'), { status: 400 });
  if (!sku || sku.length > 80) throw Object.assign(new Error('Enter a SKU of up to 80 characters.'), { status: 400 });
  if (!description || description.length > 10000) throw Object.assign(new Error('Product description is required and must be under 10,000 characters.'), { status: 400 });
  if (!Number.isFinite(price) || price <= 0 || price > 100000000) throw Object.assign(new Error('Enter a valid product price.'), { status: 400 });
  if (!Number.isInteger(stock) || stock < 0 || stock > 1000000) throw Object.assign(new Error('Stock must be a whole number between 0 and 1,000,000.'), { status: 400 });
  if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId < 1)) throw Object.assign(new Error('Choose a valid product category.'), { status: 400 });
  if (images.length > 8 || images.some(image=>!validProductPhoto(image))) {
    throw Object.assign(new Error('Use website photos, uploads or secure HTTPS URLs, with at most 8 images.'), { status: 400 });
  }

  const compareAtPrice = body.compareAtPrice === '' || body.compareAtPrice == null
    ? null
    : Number(body.compareAtPrice);
  if (compareAtPrice !== null && (!Number.isFinite(compareAtPrice) || compareAtPrice < price || compareAtPrice > 100000000)) {
    throw Object.assign(new Error('Original price must be greater than or equal to the sale price.'), { status: 400 });
  }

  return {
    name,
    slug,
    sku,
    description,
    price,
    compareAtPrice,
    stock,
    categoryId,
    sizes,
    images,
    featured: body.featured === true,
    active: body.active !== false && body.active !== 'false',
  };
}

async function ensureCategoryExists(categoryId) {
  if (categoryId === null) return;
  const [categories] = await pool.execute('SELECT id FROM shop_categories WHERE id = ? AND active = 1', [categoryId]);
  if (!categories.length) throw Object.assign(new Error('Choose an active product category.'), { status: 400 });
}

function blogInput(body) {
  const title = String(body.title || '').trim();
  const slug = slugify(body.slug || title);
  const excerpt = String(body.excerpt || '').trim();
  const bodyText = String(body.body || '').trim();
  const category = String(body.category || 'General').trim().slice(0, 100);
  const author = String(body.author || 'SastaDarzi').trim().slice(0, 120);
  const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;
  const status = body.status === 'published' ? 'published' : 'draft';

  if (title.length < 3 || title.length > 200) throw Object.assign(new Error('Article title must be 3 to 200 characters.'), { status: 400 });
  if (!slug) throw Object.assign(new Error('Enter a valid article URL slug.'), { status: 400 });
  if (!excerpt || excerpt.length > 500) throw Object.assign(new Error('Article excerpt is required and must be 500 characters or fewer.'), { status: 400 });
  if (!bodyText || bodyText.length > 50000) throw Object.assign(new Error('Article content is required and must be 50,000 characters or fewer.'), { status: 400 });
  if (imageUrl && !imageUrl.startsWith('/uploads/') && !/^https:\/\//i.test(imageUrl)) {
    throw Object.assign(new Error('Article cover image must be an uploaded image or a secure HTTPS URL.'), { status: 400 });
  }

  return { title, slug, excerpt, body: bodyText, category, author, imageUrl, status };
}

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

router.post('/auth/register', authRateLimit, asyncRoute(async (req, res) => {
  const {user,error,status} = await registerCustomer(req.body);
  if (error) return res.status(status || 400).json({error});
  await setSessionCookie(res,user);
  res.status(201).json({user});
}));

router.post('/auth/login', authRateLimit, asyncRoute(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (Buffer.byteLength(password, 'utf8') > 72) return res.status(401).json({ error: 'Email or password is incorrect.' });

  const [admins] = await pool.execute(
    'SELECT id, name, email, password_hash FROM shop_admins WHERE email = ?',
    [email],
  );
  if (admins.length) req.cmsActor=admins[0].email;
  if (admins.length && await bcrypt.compare(password, admins[0].password_hash)) {
    const user = { id: admins[0].id, name: admins[0].name, email: admins[0].email, role: 'admin' };
    await setSessionCookie(res, user);
    return res.json({ user });
  }

  if (req.body.adminOnly === true) {
    return res.status(401).json({ error: 'Administrator email or password is incorrect.' });
  }
  const [users] = await pool.execute(
    'SELECT id, name, email, phone, city, password_hash FROM users WHERE email = ?',
    [email],
  );
  if (!users.length || !(await bcrypt.compare(password, users[0].password_hash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  const user = { id: users[0].id, name: users[0].name, email: users[0].email, phone: users[0].phone, city: users[0].city, role: 'customer' };
  await setSessionCookie(res, user);
  res.json({ user });
}));

router.post('/auth/logout', async (req, res) => {
  await revokeAdmin(req);
  clearSessionCookie(res);
  res.json({ message: 'Signed out.' });
});

router.get('/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

router.get('/categories', asyncRoute(async (_req, res) => {
  const [categories] = await pool.execute(
    'SELECT id, name, slug, description FROM shop_categories WHERE active = 1 ORDER BY name',
  );
  res.json({ categories });
}));

router.get('/products', asyncRoute(async (req, res) => {
  const conditions = ['p.active = 1'];
  const values = [];
  if (req.query.category) {
    conditions.push('c.slug = ?');
    values.push(String(req.query.category));
  }
  if (req.query.q) {
    conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
    const search = `%${String(req.query.q).trim().slice(0, 100)}%`;
    values.push(search, search);
  }
  const [products] = await pool.execute(
    `SELECT p.details, p.id, p.name, p.slug, p.sku, p.description, p.price, p.compare_at_price AS compareAtPrice, p.stock, p.sizes, p.images, p.featured, c.name AS categoryName, c.slug AS categorySlug FROM shop_products p LEFT JOIN shop_categories c ON c.id = p.category_id WHERE ${conditions.join(' AND ')} ORDER BY p.featured DESC, p.created_at DESC LIMIT 100`,
    values,
  );
  res.json({ products });
}));

router.get('/products/:slug', asyncRoute(async (req, res) => {
  const [products] = await pool.execute(
    'SELECT p.details, p.id, p.name, p.slug, p.sku, p.description, p.price, p.compare_at_price AS compareAtPrice, p.stock, p.sizes, p.images, p.featured, c.name AS categoryName, c.slug AS categorySlug FROM shop_products p LEFT JOIN shop_categories c ON c.id = p.category_id WHERE p.slug = ? AND p.active = 1 LIMIT 1',
    [req.params.slug],
  );
  if (!products.length) return res.status(404).json({ error: 'Product not found.' });
  res.json({ product: products[0] });
}));

router.get('/blog', asyncRoute(async (_req, res) => {
  const [posts] = await pool.execute(
    "SELECT details, updated_at AS updatedAt, id, title, slug, excerpt, body, category, author, image_url AS imageUrl, published_at AS publishedAt FROM shop_blog_posts WHERE status = 'published' ORDER BY published_at DESC LIMIT 100",
  );
  res.json({ posts });
}));

router.get('/blog/:slug', asyncRoute(async (req, res) => {
  const [posts] = await pool.execute(
    "SELECT details, updated_at AS updatedAt, id, title, slug, excerpt, body, category, author, image_url AS imageUrl, published_at AS publishedAt FROM shop_blog_posts WHERE slug = ? AND status = 'published' LIMIT 1",
    [req.params.slug],
  );
  if (!posts.length) return res.status(404).json({ error: 'Article not found.' });
  res.json({ post: posts[0] });
}));

router.post('/orders', requireAuth, asyncRoute(async (req, res) => {
  const paymentMethod = req.body.paymentMethod ?? 'cod';
  if (!['cod','bank_transfer'].includes(paymentMethod)) return res.status(400).json({error:'Choose cash on delivery or bank transfer.'});
  const items = req.body.items;
  const phone = String(req.body.phone || '').trim();
  const address = String(req.body.address || '').trim();
  const city = String(req.body.city || '').trim();
  const notes = String(req.body.notes || '').trim();
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) return res.status(400).json({ error: 'Your cart must contain between 1 and 30 items.' });
  if (!/^[+0-9() -]{7,30}$/.test(phone)) return res.status(400).json({ error: 'Enter a valid phone number.' });
  if (address.length < 8 || address.length > 500) return res.status(400).json({ error: 'Delivery address must be 8 to 500 characters.' });
  if (city.length < 2 || city.length > 120) return res.status(400).json({ error: 'Enter a valid city.' });
  if (notes.length > 1000) return res.status(400).json({ error: 'Order notes must be 1,000 characters or fewer.' });

  const normalizedItems = items.map((item) => ({
    productId: Number(item.productId),
    quantity: Number(item.quantity),
    size: String(item.size || '').trim().slice(0, 80),
  })).sort((a, b) => a.productId - b.productId);
  if (normalizedItems.some((item) => !Number.isInteger(item.productId) || item.productId < 1 || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)) {
    return res.status(400).json({ error: 'One or more cart items are invalid.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const products = new Map();
    const quantitiesByProduct = new Map();
    for (const item of normalizedItems) {
      if (!products.has(item.productId)) {
        const [rows] = await connection.execute(
          'SELECT id, name, sku, price, stock, sizes FROM shop_products WHERE id = ? AND active = 1 FOR UPDATE',
          [item.productId],
        );
        if (!rows.length) {
          const error = new Error('A product in your cart is no longer available.');
          error.status = 409;
          throw error;
        }
        products.set(item.productId, rows[0]);
      }
      const product = products.get(item.productId);
      const sizes = parseArray(product.sizes);
      if (sizes.length && !sizes.includes(item.size)) {
        const error = new Error(`Please choose a valid size for ${product.name}.`);
        error.status = 400;
        throw error;
      }
      quantitiesByProduct.set(item.productId, (quantitiesByProduct.get(item.productId) || 0) + item.quantity);
    }

    for (const [productId, quantity] of quantitiesByProduct) {
      if (products.get(productId).stock < quantity) {
        const error = new Error(`${products.get(productId).name} has only ${products.get(productId).stock} left in stock.`);
        error.status = 409;
        throw error;
      }
    }

    const lineItems = normalizedItems.map((item) => ({
      ...item,
      product: products.get(item.productId),
      unitPrice: Number(products.get(item.productId).price),
    }));
    const subtotalCents = lineItems.reduce(
      (total, item) => total + Math.round(item.unitPrice * 100) * item.quantity,
      0,
    );
    const subtotal = subtotalCents / 100;
    const orderNumber = `SD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const [orderResult] = await connection.execute(
      'INSERT INTO shop_orders (order_number, user_id, customer_name, phone, email, address, city, notes, subtotal, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [orderNumber, req.user.id, req.user.name, phone, req.user.email, address, city, notes || null, subtotal, paymentMethod],
    );

    for (const item of lineItems) {
      await connection.execute(
        'INSERT INTO shop_order_items (order_id, product_id, product_name, product_sku, unit_price, quantity, size) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [orderResult.insertId, item.product.id, item.product.name, item.product.sku, item.unitPrice, item.quantity, item.size || null],
      );
    }
    for (const [productId, quantity] of quantitiesByProduct) {
      await connection.execute('UPDATE shop_products SET stock = stock - ? WHERE id = ?', [quantity, productId]);
    }
    await connection.commit();
    res.status(201).json({ order: { id: orderResult.insertId, orderNumber, subtotal, status: 'pending', paymentMethod, paymentStatus:'unpaid' } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.get('/orders', requireAuth, asyncRoute(async (req, res) => {
  const [orders] = await pool.execute(
    'SELECT id, order_number AS orderNumber, customer_name AS customerName, phone, email, address, city, subtotal, status, payment_method AS paymentMethod, payment_status AS paymentStatus, created_at AS createdAt FROM shop_orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
    [req.user.id],
  );
  if (!orders.length) return res.json({ orders: [] });
  const ids = orders.map((order) => order.id);
  const placeholders = ids.map(() => '?').join(',');
  const [items] = await pool.execute(
    `SELECT order_id AS orderId, product_name AS productName, product_sku AS productSku, unit_price AS unitPrice, quantity, size FROM shop_order_items WHERE order_id IN (${placeholders}) ORDER BY id`,
    ids,
  );
  const itemsByOrder = new Map();
  for (const item of items) {
    const group = itemsByOrder.get(item.orderId) || [];
    group.push(item);
    itemsByOrder.set(item.orderId, group);
  }
  res.json({ orders: orders.map((order) => ({ ...order, items: itemsByOrder.get(order.id) || [] })) });
}));

router.get('/admin/summary', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT (SELECT COUNT(*) FROM cms_inquiries WHERE status='new') AS newInquiries, (SELECT COUNT(*) FROM shop_products WHERE active = 1) AS products, (SELECT COUNT(*) FROM shop_categories WHERE active = 1) AS categories, (SELECT COUNT(*) FROM shop_orders WHERE status IN ('pending', 'confirmed', 'processing')) AS openOrders, (SELECT COUNT(*) FROM shop_blog_posts WHERE status = 'published') AS publishedPosts",
  );
  res.json({ summary: rows[0] });
}));

router.get('/admin/upload', (_req, res) => res.status(405).json({ error: 'Use POST to upload an image.' }));

router.post('/admin/upload', requireAuth, requireAdmin, (req, res, next) => {
  upload.single('image')(req, res, async (error) => {
    if (error) return next(error);
    if (!req.file) return res.status(400).json({ error: 'Choose an image to upload.' });
    try {
      const bytes=await readFile(req.file.path);
      const type=req.file.mimetype;
      const valid=type==='image/png'?bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a':
        type==='image/jpeg'?bytes.subarray(0,3).toString('hex')==='ffd8ff':
        type==='image/webp'?bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP':
        ['ftypavif','ftypavis'].includes(bytes.toString('ascii',4,12));
      if(!valid) {
        await unlink(req.file.path);
        return res.status(400).json({error:'The file does not match the selected image format.'});
      }
    } catch(err) {return next(err);}
    res.status(201).json({ imageUrl: `/uploads/${req.file.filename}` });
  });
});

router.get('/admin/products', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const [products] = await pool.execute(
    'SELECT details, id, category_id AS categoryId, name, slug, sku, description, price, compare_at_price AS compareAtPrice, stock, sizes, images, featured, active FROM shop_products ORDER BY created_at DESC',
  );
  res.json({ products });
}));

router.post('/admin/products', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const product = productInput(req.body);
  await ensureCategoryExists(product.categoryId);
  const [result] = await pool.execute(
    'INSERT INTO shop_products (details, category_id, name, slug, sku, description, price, compare_at_price, stock, sizes, images, featured, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [details(req.body), product.categoryId, product.name, product.slug, product.sku, product.description, product.price, product.compareAtPrice, product.stock, JSON.stringify(product.sizes), JSON.stringify(product.images), product.featured, product.active],
  );
  res.status(201).json({ product: { id: result.insertId, ...product } });
}));

router.put('/admin/products/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid product ID.' });
  const product = productInput(req.body);
  await ensureCategoryExists(product.categoryId);
  const [result] = await pool.execute(
    'UPDATE shop_products SET details=?, category_id = ?, name = ?, slug = ?, sku = ?, description = ?, price = ?, compare_at_price = ?, stock = ?, sizes = ?, images = ?, featured = ?, active = ? WHERE id = ?',
    [details(req.body), product.categoryId, product.name, product.slug, product.sku, product.description, product.price, product.compareAtPrice, product.stock, JSON.stringify(product.sizes), JSON.stringify(product.images), product.featured, product.active, id],
  );
  if (!result.affectedRows) return res.status(404).json({ error: 'Product not found.' });
  res.json({ product: { id, ...product } });
}));

router.delete('/admin/products/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid product ID.' });
  const [result] = await pool.execute('UPDATE shop_products SET active = 0 WHERE id = ?', [id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Product not found.' });
  res.json({ message: 'Product hidden from the shop.' });
}));

router.get('/admin/categories', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const [categories] = await pool.execute('SELECT id, name, slug, description, active FROM shop_categories ORDER BY name');
  res.json({ categories });
}));

router.post('/admin/categories', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const slug = slugify(req.body.slug || name);
  const description = String(req.body.description || '').trim();
  if (name.length < 2 || name.length > 120 || !slug) return res.status(400).json({ error: 'Enter a category name and valid URL slug.' });
  if (description.length > 2000) return res.status(400).json({ error: 'Category description must be under 2,000 characters.' });
  const [result] = await pool.execute(
    'INSERT INTO shop_categories (name, slug, description) VALUES (?, ?, ?)',
    [name, slug, description || null],
  );
  res.status(201).json({ category: { id: result.insertId, name, slug, description, active: 1 } });
}));

router.put('/admin/categories/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  const name = String(req.body.name || '').trim();
  const slug = slugify(req.body.slug || name);
  const description = String(req.body.description || '').trim();
  const active = req.body.active !== false && req.body.active !== 'false';
  if (!Number.isInteger(id) || id < 1 || name.length < 2 || name.length > 120 || !slug) return res.status(400).json({ error: 'Enter a valid category name and URL slug.' });
  if (description.length > 2000) return res.status(400).json({ error: 'Category description must be under 2,000 characters.' });
  const [result] = await pool.execute(
    'UPDATE shop_categories SET name = ?, slug = ?, description = ?, active = ? WHERE id = ?',
    [name, slug, description || null, active, id],
  );
  if (!result.affectedRows) return res.status(404).json({ error: 'Category not found.' });
  res.json({ category: { id, name, slug, description, active } });
}));

router.delete('/admin/categories/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid category ID.' });
  const [result] = await pool.execute('UPDATE shop_categories SET active = 0 WHERE id = ?', [id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Category not found.' });
  res.json({ message: 'Category hidden from product filters.' });
}));

router.get('/admin/blog', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const [posts] = await pool.execute(
    'SELECT details, updated_at AS updatedAt, id, title, slug, excerpt, body, category, author, image_url AS imageUrl, status, published_at AS publishedAt, created_at AS createdAt FROM shop_blog_posts ORDER BY updated_at DESC',
  );
  res.json({ posts });
}));

router.post('/admin/blog', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const post = blogInput(req.body);
  const [result] = await pool.execute(
    'INSERT INTO shop_blog_posts (details, title, slug, excerpt, body, category, author, image_url, status, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [details(req.body), post.title, post.slug, post.excerpt, post.body, post.category, post.author, post.imageUrl, post.status, post.status === 'published' ? new Date() : null],
  );
  res.status(201).json({ post: { id: result.insertId, ...post } });
}));

router.put('/admin/blog/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid article ID.' });
  const post = blogInput(req.body);
  const [result] = await pool.execute(
    "UPDATE shop_blog_posts SET details=?, title = ?, slug = ?, excerpt = ?, body = ?, category = ?, author = ?, image_url = ?, status = ?, published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, CURRENT_TIMESTAMP) ELSE NULL END WHERE id = ?",
    [details(req.body), post.title, post.slug, post.excerpt, post.body, post.category, post.author, post.imageUrl, post.status, post.status, id],
  );
  if (!result.affectedRows) return res.status(404).json({ error: 'Article not found.' });
  res.json({ post: { id, ...post } });
}));

router.delete('/admin/blog/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid article ID.' });
  const [result] = await pool.execute('DELETE FROM shop_blog_posts WHERE id = ?', [id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Article not found.' });
  res.json({ message: 'Article deleted.' });
}));

router.get('/admin/orders', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const [orders] = await pool.execute(
    'SELECT id, order_number AS orderNumber, customer_name AS customerName, phone, email, address, city, subtotal, status, payment_method AS paymentMethod, payment_status AS paymentStatus, created_at AS createdAt FROM shop_orders ORDER BY created_at DESC LIMIT 200',
  );
  if (!orders.length) return res.json({ orders: [] });
  const ids = orders.map((order) => order.id);
  const placeholders = ids.map(() => '?').join(',');
  const [items] = await pool.execute(
    `SELECT order_id AS orderId, product_name AS productName, product_sku AS productSku, unit_price AS unitPrice, quantity, size FROM shop_order_items WHERE order_id IN (${placeholders}) ORDER BY id`,
    ids,
  );
  const itemsByOrder = new Map();
  for (const item of items) {
    const group = itemsByOrder.get(item.orderId) || [];
    group.push(item);
    itemsByOrder.set(item.orderId, group);
  }
  res.json({ orders: orders.map((order) => ({ ...order, items: itemsByOrder.get(order.id) || [] })) });
}));

router.patch('/admin/orders/:id/payment', requireAuth, requireAdmin, asyncRoute(async (req,res)=>{
  if(!/^[1-9]\d*$/.test(req.params.id)||req.body.paymentStatus!=='paid')return res.status(400).json({error:'Invalid payment update.'});
  const [result]=await pool.execute("UPDATE shop_orders SET payment_status='paid' WHERE id=? AND status<>'cancelled' AND payment_status='unpaid'",[req.params.id]);
  if(!result.affectedRows)return res.status(409).json({error:'Order is missing, cancelled or already paid.'});
  res.json({paymentStatus:'paid'});
}));

router.patch('/admin/orders/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body.status || '');
  if (!Number.isInteger(id) || id < 1 || !statuses.includes(status)) return res.status(400).json({ error: 'Choose a valid order status.' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [orders] = await connection.execute('SELECT id, status FROM shop_orders WHERE id = ? FOR UPDATE', [id]);
    if (!orders.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Order not found.' });
    }
    const previousStatus = orders[0].status;
    if (previousStatus === 'cancelled' && status !== 'cancelled') {
      await connection.rollback();
      return res.status(409).json({ error: 'Cancelled orders cannot be reopened.' });
    }
    if (previousStatus !== 'cancelled' && status === 'cancelled') {
      if (!['pending', 'confirmed'].includes(previousStatus)) {
        await connection.rollback();
        return res.status(409).json({ error: 'Only pending or confirmed orders can be cancelled.' });
      }
      const [items] = await connection.execute('SELECT product_id AS productId, quantity FROM shop_order_items WHERE order_id = ?', [id]);
      for (const item of items) {
        if (item.productId) {
          await connection.execute('UPDATE shop_products SET stock = stock + ? WHERE id = ?', [item.quantity, item.productId]);
        }
      }
    }
    await connection.execute('UPDATE shop_orders SET status = ? WHERE id = ?', [status, id]);
    await connection.commit();
    res.json({ order: { id, status } });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

export default router;
