import CmsFields from '../components/CmsFields';
import CmsInbox from '../components/CmsInbox';
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, History, FileText, LayoutDashboard, Package, Pencil, ShoppingBag, Trash2 } from 'lucide-react';
import { api, listValue } from '../shop/api';
import { useShop } from '../shop/useShop';
import { formatPrice } from '../shop/format';

const TABS = [
  {id:'inbox',label:'Requests',icon:Inbox},
  {id:'activity',label:'Activity',icon:History},
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'blog', label: 'Blog', icon: FileText },
];
const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const EMPTY_PRODUCT = {
  name: '', slug: '', sku: '', description: '', price: '', compareAtPrice: '',
  stock: '0', categoryId: '', sizes: '', images: [], featured: false, active: true,
};
const EMPTY_CATEGORY = { name: '', slug: '', description: '', active: true };
const EMPTY_POST = {
  title: '', slug: '', excerpt: '', body: '', category: 'Stitching Tips',
  author: 'SastaDarzi', imageUrl: '', status: 'draft',
};

function slugFrom(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function FormField({ label, children }) {
  return <label className="block text-sm font-semibold text-gray-700">{label}{children}</label>;
}

function TextInput({ className = '', ...props }) {
  return <input {...props} className={`mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none ${className}`} />;
}

function TextArea({ className = '', ...props }) {
  return <textarea {...props} className={`mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none ${className}`} />;
}

function AdminLogin() {
  const { signIn } = useShop();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      const account = await signIn(form.get('email').trim(), form.get('password'), true);
      if (account.role !== 'admin') setError('Please use a website administrator account.');
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-[80vh] bg-[#f7f5ef] text-gray-900 flex items-center justify-center px-5 pt-28 pb-16">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm space-y-5">
        <h1 className="text-3xl font-bold font-serif">Website admin</h1>
        <FormField label="Email"><TextInput name="email" type="email" required autoComplete="username" /></FormField>
        <FormField label="Password"><TextInput name="password" type="password" required autoComplete="current-password" /></FormField>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={pending} className="w-full rounded-lg bg-[#D4AF37] py-3 text-sm font-bold text-black disabled:opacity-60">
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
        <a href="/app/login" className="block text-center text-sm underline">Staff portal login</a>
      </form>
    </div>
  );
}

export default function AdminPage() {
  const { user, authLoading, signOut } = useShop();
  const [tab, setTab] = useState('products');
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [posts, setPosts] = useState([]);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY);
  const [postForm, setPostForm] = useState(EMPTY_POST);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [productImage, setProductImage] = useState(null);
  const [postImage, setPostImage] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [summaryResult, productResult, categoryResult, orderResult, postResult] = await Promise.all([
        api('/admin/summary'),
        api('/admin/products'),
        api('/admin/categories'),
        api('/admin/orders'),
        api('/admin/blog'),
      ]);
      setSummary(summaryResult.summary);
      setProducts(productResult.products);
      setCategories(categoryResult.categories);
      setOrders(orderResult.orders);
      setPosts(postResult.posts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadData().catch((requestError) => setError(requestError.message));
    }
  }, [user, loadData]);

  const perform = async (action, successMessage) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await action();
      await loadData();
      setNotice(successMessage);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (file) => {
    if (!file) return null;
    const body = new FormData();
    body.append('image', file);
    const result = await api('/admin/upload', { method: 'POST', body });
    return result.imageUrl;
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    await perform(async () => {
      const images = [...productForm.images];
      if (images.length + (productImage?.length || 0) > 8) throw new Error('Choose at most eight images in total.');
      for (const file of productImage || []) images.push(await uploadImage(file));
      const payload = {
        ...productForm,
        slug: productForm.slug || slugFrom(productForm.name),
        price: Number(productForm.price),
        compareAtPrice: productForm.compareAtPrice ? Number(productForm.compareAtPrice) : null,
        stock: Number(productForm.stock),
        categoryId: productForm.categoryId || null,
        sizes: productForm.sizes.split(',').map((size) => size.trim()).filter(Boolean),
        images,
      };
      await api(editingProduct ? `/admin/products/${editingProduct}` : '/admin/products', {
        method: editingProduct ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setProductForm(EMPTY_PRODUCT);
      setProductImage(null);
      setEditingProduct(null);
    }, editingProduct ? 'Product updated.' : 'Product created.');
  };

  const startProductEdit = (product) => {
    setEditingProduct(product.id);
    setProductImage(null);
    setProductForm({
      details:product.details,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      description: product.description,
      price: String(product.price),
      compareAtPrice: product.compareAtPrice == null ? '' : String(product.compareAtPrice),
      stock: String(product.stock),
      categoryId: product.categoryId || '',
      sizes: listValue(product.sizes).join(', '),
      images: listValue(product.images),
      featured: Boolean(product.featured),
      active: Boolean(product.active),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveCategory = async (event) => {
    event.preventDefault();
    await perform(async () => {
      await api(editingCategory ? `/admin/categories/${editingCategory}` : '/admin/categories', {
        method: editingCategory ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...categoryForm,
          slug: categoryForm.slug || slugFrom(categoryForm.name),
        }),
      });
      setCategoryForm(EMPTY_CATEGORY);
      setEditingCategory(null);
    }, editingCategory ? 'Category updated.' : 'Category created.');
  };

  const startCategoryEdit = (category) => {
    setEditingCategory(category.id);
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      active: Boolean(category.active),
    });
  };

  const savePost = async (event) => {
    event.preventDefault();
    await perform(async () => {
      const imageUrl = await uploadImage(postImage);
      await api(editingPost ? `/admin/blog/${editingPost}` : '/admin/blog', {
        method: editingPost ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...postForm,
          slug: postForm.slug || slugFrom(postForm.title),
          imageUrl: imageUrl || postForm.imageUrl || null,
        }),
      });
      setPostForm(EMPTY_POST);
      setPostImage(null);
      setEditingPost(null);
    }, editingPost ? 'Article updated.' : 'Article saved.');
  };

  const startPostEdit = (post) => {
    setEditingPost(post.id);
    setPostImage(null);
    setPostForm({
      details:post.details, publishedAt:post.publishedAt, updatedAt:post.updatedAt,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      body: post.body,
      category: post.category,
      author: post.author,
      imageUrl: post.imageUrl || '',
      status: post.status,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateOrderStatus = (orderId, status) => perform(
    () => api(`/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
    'Order status updated.',
  );

  if (authLoading) return <div className="min-h-[65vh] flex items-center justify-center text-gray-500">Checking administrator access...</div>;
  if (user?.role !== 'admin') return <AdminLogin />;

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-gray-900 pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#9b7713] font-bold">SastaDarzi back office</p>
            <h1 className="mt-2 text-3xl md:text-4xl font-bold font-serif">Website dashboard</h1>
            <p className="mt-2 text-sm text-gray-500">Signed in as {user.email}</p>
            <button className="mt-2 underline text-sm" onClick={()=>signOut().catch(e=>setError(e.message))}>Sign out</button>
          </div>
          <button type="button" onClick={() => { setError(''); loadData().catch((requestError) => setError(requestError.message)); }} disabled={loading} className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold hover:border-[#D4AF37]">{loading ? 'Refreshing...' : 'Refresh data'}</button>
        </div>

        {error && <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}

        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-7">
            {[
              ['Active products', summary.products],
              ['Categories', summary.categories],
              ['Open orders', summary.openOrders],
              ['Published articles', summary.publishedPosts],
            ].map(([label, count]) => <div key={label} className="rounded-xl bg-white border border-gray-200 p-4"><p className="text-xs text-gray-500">{label}</p><p className="mt-1 text-2xl font-bold">{count}</p></div>)}
          </div>
        )}

        <div className="mt-8 flex gap-2 overflow-x-auto border-b border-gray-300">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)} className={`shrink-0 flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 ${tab === id ? 'border-[#D4AF37] text-[#80600b]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}>
              <Icon className="w-4 h-4" /> {label}{id==='inbox' && summary?.newInquiries>0 && <span className="rounded-full bg-black text-white px-2">{summary.newInquiries}</span>}
            </button>
          ))}
        </div>

        {(tab==='inbox'||tab==='activity') && <CmsInbox key={tab} activity={tab==='activity'} changed={()=>loadData().catch(e=>setError(e.message))}/>}
        {tab === 'products' && (
          <div className="grid xl:grid-cols-[420px_1fr] gap-6 mt-6 items-start">
            <form onSubmit={saveProduct} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{editingProduct ? 'Edit product' : 'Add product'}</h2>{editingProduct && <button type="button" onClick={() => { setEditingProduct(null); setProductForm(EMPTY_PRODUCT); }} className="text-xs underline">Cancel edit</button>}</div>
              <FormField label="Product name"><TextInput required minLength={2} maxLength={180} value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /></FormField>
              <FormField label="URL slug (optional)"><TextInput value={productForm.slug} onChange={(event) => setProductForm({ ...productForm, slug: event.target.value })} placeholder={slugFrom(productForm.name) || 'product-name'} /></FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="SKU"><TextInput required value={productForm.sku} onChange={(event) => setProductForm({ ...productForm, sku: event.target.value })} /></FormField>
                <FormField label="Category"><select value={productForm.categoryId} onChange={(event) => setProductForm({ ...productForm, categoryId: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"><option value="">Uncategorized</option>{categories.filter((category) => category.active).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></FormField>
              </div>
              <FormField label="Description"><TextArea required rows="4" maxLength={10000} value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /></FormField>
              <div className="grid grid-cols-3 gap-3">
                <FormField label="Price (PKR)"><TextInput required type="number" min="1" step="1" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /></FormField>
                <FormField label="Original price"><TextInput type="number" min="1" step="1" value={productForm.compareAtPrice} onChange={(event) => setProductForm({ ...productForm, compareAtPrice: event.target.value })} /></FormField>
                <FormField label="Stock"><TextInput required type="number" min="0" step="1" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></FormField>
              </div>
              <FormField label="Sizes (comma separated)"><TextInput value={productForm.sizes} onChange={(event) => setProductForm({ ...productForm, sizes: event.target.value })} placeholder="S, M, L, XL" /></FormField>
              <CmsFields form={productForm} setForm={setProductForm} slug={slugFrom(productForm.name)} />
              <FormField label="Gallery ? up to 8 images, 5 MB each">
                <TextInput key={String(editingProduct)+String(productImage===null)} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => setProductImage(Array.from(event.target.files || []))} />
              </FormField>
              {productImage?.length>0 && <p className="text-sm">{productImage.length} selected for upload on save.</p>}
              <div className="grid grid-cols-2 gap-3">{productForm.images.map((src,i)=><div key={src+i}>
                <img src={src} alt="" className="h-28 w-full rounded-xl object-cover" />
                <button type="button" className="text-xs font-semibold mr-2" disabled={!i} onClick={()=>setProductForm({...productForm,images:[src,...productForm.images.filter((_,n)=>n!==i)]})}>{i?'Use as cover':'Cover'}</button>
                <button type="button" className="text-xs text-red-800" onClick={()=>setProductForm({...productForm,images:productForm.images.filter((_,n)=>n!==i)})}>Remove</button>
              </div>)}</div>
              <div className="flex gap-5">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={productForm.featured} onChange={(event) => setProductForm({ ...productForm, featured: event.target.checked })} /> Featured</label>
                {<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={productForm.active} onChange={(event) => setProductForm({ ...productForm, active: event.target.checked })} /> Visible in shop</label>}
              </div>
              <button disabled={saving} className="w-full rounded-lg bg-[#D4AF37] py-3 text-sm font-bold text-black disabled:opacity-60">{saving ? 'Saving...' : editingProduct ? 'Save product' : 'Add product'}</button>
            </form>

            <section className="space-y-3">
              <h2 className="text-xl font-bold">Products ({products.length})</h2>
              {products.map((product) => (
                <article key={product.id} className="bg-white border border-gray-200 rounded-xl p-4 flex gap-4 items-center">
                  <div className="w-16 h-20 rounded-lg bg-gray-100 overflow-hidden shrink-0">{listValue(product.images)[0] && <img src={listValue(product.images)[0]} alt="" className="w-full h-full object-cover" />}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate">{product.name}</p>
                    <p className="text-xs text-gray-500">{product.sku} · {formatPrice(product.price)} · {product.stock} stock</p>
                    {!product.active && <span className="text-xs text-red-700">Hidden</span>}
                  </div>
                  <button type="button" onClick={() => startProductEdit(product)} aria-label={`Edit ${product.name}`} className="p-2 text-gray-600 hover:text-black"><Pencil className="w-4 h-4" /></button>
                  {product.active && <button type="button" onClick={() => perform(() => api(`/admin/products/${product.id}`, { method: 'DELETE' }), 'Product hidden from the shop.')} aria-label={`Hide ${product.name}`} className="p-2 text-gray-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>}
                </article>
              ))}
              {!products.length && !loading && <p className="rounded-xl bg-white border border-gray-200 p-6 text-sm text-gray-500">Add your first product using the form.</p>}
            </section>
          </div>
        )}

        {tab === 'categories' && (
          <div className="grid lg:grid-cols-[360px_1fr] gap-6 mt-6 items-start">
            <form onSubmit={saveCategory} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
              <h2 className="text-xl font-bold">{editingCategory ? 'Edit category' : 'Add category'}</h2>
              <FormField label="Category name"><TextInput required minLength={2} value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} /></FormField>
              <FormField label="URL slug (optional)"><TextInput value={categoryForm.slug} onChange={(event) => setCategoryForm({ ...categoryForm, slug: event.target.value })} placeholder={slugFrom(categoryForm.name) || 'category-name'} /></FormField>
              <FormField label="Description"><TextArea rows="3" maxLength={2000} value={categoryForm.description} onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })} /></FormField>
              {editingCategory && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={categoryForm.active} onChange={(event) => setCategoryForm({ ...categoryForm, active: event.target.checked })} /> Visible in shop</label>}
              <button disabled={saving} className="w-full rounded-lg bg-[#D4AF37] py-3 text-sm font-bold text-black disabled:opacity-60">{editingCategory ? 'Save category' : 'Add category'}</button>
              {editingCategory && <button type="button" onClick={() => { setEditingCategory(null); setCategoryForm(EMPTY_CATEGORY); }} className="w-full text-sm text-gray-500 underline">Cancel</button>}
            </form>
            <section className="space-y-3">
              <h2 className="text-xl font-bold">Categories ({categories.length})</h2>
              {categories.map((category) => <article key={category.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3">
                <div className="flex-1"><p className="font-bold">{category.name}</p><p className="text-xs text-gray-500">/{category.slug} {category.active ? '' : '· hidden'}</p></div>
                <button type="button" onClick={() => startCategoryEdit(category)} aria-label={`Edit ${category.name}`} className="p-2"><Pencil className="w-4 h-4" /></button>
                {category.active && <button type="button" onClick={() => perform(() => api(`/admin/categories/${category.id}`, { method: 'DELETE' }), 'Category hidden.')} aria-label={`Hide ${category.name}`} className="p-2 text-gray-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>}
              </article>)}
            </section>
          </div>
        )}

        {tab === 'orders' && (
          <section className="mt-6 space-y-4">
            <h2 className="text-xl font-bold">Customer orders ({orders.length})</h2>
            {orders.map((order) => <article key={order.id} className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                  <p className="font-bold text-lg">{order.orderNumber} <span className="text-xs font-normal text-gray-500">· {new Date(order.createdAt).toLocaleString()}</span></p>
                  <p className="mt-1 text-sm">{order.customerName} · <a className="underline" href={`tel:${order.phone}`}>{order.phone}</a> · {order.email}</p>
                  <p className="text-sm text-gray-600">{order.address}, {order.city}</p>
                </div>
                <div className="flex items-center gap-3">
                  <strong>{formatPrice(order.subtotal)}</strong>
                  <select value={order.status} disabled={saving || order.status === 'cancelled'} onChange={(event) => updateOrderStatus(order.id, event.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm capitalize">
                    {ORDER_STATUSES.filter((status) => status !== 'cancelled' || ['pending', 'confirmed', 'cancelled'].includes(order.status)).map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </div>
              </div>
              <ul className="mt-4 border-t border-gray-100 pt-3 space-y-1">
                {order.items.map((item, index) => <li key={`${item.productSku}-${index}`} className="text-sm text-gray-600">{item.productName}{item.size ? ` (${item.size})` : ''} × {item.quantity} · {formatPrice(item.unitPrice)}</li>)}
              </ul>
              {order.notes && <p className="mt-3 text-sm text-gray-500">Customer note: {order.notes}</p>}
            </article>)}
            {!orders.length && <p className="rounded-xl bg-white border border-gray-200 p-6 text-sm text-gray-500">Orders will appear here after a customer checks out.</p>}
          </section>
        )}

        {tab === 'blog' && (
          <div className="grid xl:grid-cols-[440px_1fr] gap-6 mt-6 items-start">
            <form onSubmit={savePost} className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{editingPost ? 'Edit article' : 'Write an article'}</h2>{editingPost && <button type="button" onClick={() => { setEditingPost(null); setPostForm(EMPTY_POST); }} className="text-xs underline">Cancel edit</button>}</div>
              <FormField label="Title"><TextInput required minLength={3} maxLength={200} value={postForm.title} onChange={(event) => setPostForm({ ...postForm, title: event.target.value })} /></FormField>
              <FormField label="URL slug (optional)"><TextInput value={postForm.slug} onChange={(event) => setPostForm({ ...postForm, slug: event.target.value })} placeholder={slugFrom(postForm.title) || 'article-title'} /></FormField>
              <FormField label="Short excerpt"><TextArea required maxLength={500} rows="2" value={postForm.excerpt} onChange={(event) => setPostForm({ ...postForm, excerpt: event.target.value })} /></FormField>
              <FormField label="Article content ? use ## for headings and - for list items"><TextArea required maxLength={50000} rows="10" value={postForm.body} onChange={(event) => setPostForm({ ...postForm, body: event.target.value })} /></FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Category"><TextInput value={postForm.category} onChange={(event) => setPostForm({ ...postForm, category: event.target.value })} /></FormField>
                <FormField label="Author"><TextInput value={postForm.author} onChange={(event) => setPostForm({ ...postForm, author: event.target.value })} /></FormField>
              </div>
              <FormField label="Cover image (max 5 MB)"><TextInput type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => setPostImage(event.target.files?.[0] || null)} /></FormField>
              {postForm.imageUrl && !postImage && <p className="text-xs text-gray-500">Current cover image <img src={postForm.imageUrl} className="mt-2 w-36 rounded-lg" alt="" /></p>}
              <CmsFields article form={postForm} setForm={setPostForm} slug={slugFrom(postForm.title)} />
              <FormField label="Publication status">
                <select value={postForm.status} onChange={(event) => setPostForm({ ...postForm, status: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"><option value="draft">Draft</option><option value="published">Published</option></select>
              </FormField>
              <button disabled={saving} className="w-full rounded-lg bg-[#D4AF37] py-3 text-sm font-bold text-black disabled:opacity-60">{saving ? 'Saving...' : editingPost ? 'Save article' : 'Save article'}</button>
            </form>
            <section className="space-y-3">
              <h2 className="text-xl font-bold">Articles ({posts.length})</h2>
              {posts.map((post) => <article key={post.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0"><p className="font-bold truncate">{post.title}</p><p className="text-xs text-gray-500">{post.category} · <span className="capitalize">{post.status}</span></p></div>
                {post.status === 'published' && <Link to={`/blog/${post.slug}`} target="_blank" className="text-xs font-semibold underline">View</Link>}
                <button type="button" onClick={() => startPostEdit(post)} aria-label={`Edit ${post.title}`} className="p-2"><Pencil className="w-4 h-4" /></button>
                <button type="button" onClick={() => perform(() => api(`/admin/blog/${post.id}`, { method: 'DELETE' }), 'Article deleted.')} aria-label={`Delete ${post.title}`} className="p-2 text-gray-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
              </article>)}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
