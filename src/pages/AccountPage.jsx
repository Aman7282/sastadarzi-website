import SignupCaptcha from '../../shared/SignupCaptcha';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogOut, Package, ShieldCheck } from 'lucide-react';
import { api } from '../shop/api';
import { useShop } from '../shop/useShop';
import { formatPrice } from '../shop/format';

export default function AccountPage() {
  const { user, authLoading, authError, signIn, register, signOut } = useShop();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = useMemo(() => {
    const requested = searchParams.get('redirect');
    return requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : '/account';
  }, [searchParams]);
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', password: '' });
  const [orderData, setOrderData] = useState({ userId: null, orders: [], error: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    api('/orders')
      .then(({ orders: result }) => {
        if (active) setOrderData({ userId, orders: result, error: '' });
      })
      .catch((requestError) => {
        if (active) setOrderData({ userId, orders: [], error: requestError.message });
      });
    return () => { active = false; };
  }, [userId]);

  const orders = orderData.userId === user?.id ? orderData.orders : [];
  const ordersError = orderData.userId === user?.id ? orderData.error : '';

  const [challenge, refresh] = useState(0);
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') await register(form.name, form.email, form.phone, form.city, form.password, new FormData(event.currentTarget));
      else await signIn(form.email, form.password);
      navigate(redirectTo, { replace: true });
    } catch (requestError) {
      if (mode === 'register') refresh(n => n+1);
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const logout = async () => {
    setError('');
    try {
      await signOut();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-gray-900 pt-32 pb-20 px-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold font-serif">Your account</h1>
        <a className="inline-block underline my-4" href="/app/user/login">Open measurements and tailoring orders</a>
        {authLoading ? <p className="mt-6 text-gray-500">Checking your sign-in...</p> : user ? (
          <div className="mt-8 grid lg:grid-cols-[300px_1fr] gap-6 items-start">
            <section className="bg-white rounded-2xl border border-gray-200 p-6">
              <div className="w-12 h-12 rounded-full bg-[#D4AF37]/20 flex items-center justify-center font-bold text-xl">{user.name.slice(0, 1).toUpperCase()}</div>
              <h2 className="mt-4 text-xl font-bold">{user.name}</h2>
              <p className="text-sm text-gray-500 break-all">{user.email}</p>
              <button type="button" onClick={logout} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-red-700"><LogOut className="w-4 h-4" /> Sign out</button>
              {user.role === 'admin' && <Link to="/admin" className="mt-4 flex items-center gap-2 text-sm font-bold text-[#9b7713]"><ShieldCheck className="w-4 h-4" /> Open store admin</Link>}
            </section>

            <section className="bg-white rounded-2xl border border-gray-200 p-6">
              <div className="flex items-center gap-3">
                <Package className="w-5 h-5 text-[#9b7713]" />
                <h2 className="text-xl font-bold">Order history</h2>
              </div>
              {ordersError && <p role="alert" className="mt-4 text-sm text-red-700">{ordersError}</p>}
              {!ordersError && !orders.length ? <p className="mt-6 text-sm text-gray-500">Your orders will appear here after checkout.</p> : (
                <div className="mt-5 space-y-4">
                  {orders.map((order) => (
                    <article key={order.id} className="rounded-xl border border-gray-200 p-4">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <p className="font-bold">{order.orderNumber}</p>
                          <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{formatPrice(order.subtotal)}</p>
                          <p className="capitalize text-xs text-[#8a6a13]">{order.status} · {order.paymentMethod==='bank_transfer'?'Bank transfer':'Cash on delivery'} / {order.paymentStatus}</p>
                        </div>
                      </div>
                      <ul className="mt-3 border-t border-gray-100 pt-3 space-y-1">
                        {order.items.map((item, index) => <li key={`${item.productSku}-${index}`} className="text-sm text-gray-600">{item.productName}{item.size ? ` (${item.size})` : ''} × {item.quantity}</li>)}
                      </ul>
                      {order.paymentMethod==='bank_transfer' && order.paymentStatus==='unpaid' && order.status!=='cancelled' && <a className="inline-block mt-3 underline text-sm" target="_blank" rel="noreferrer" href={'https://wa.me/923158212978?text='+encodeURIComponent('Please confirm the total and bank details for order '+order.orderNumber)}>Request bank details on WhatsApp</a>}
                      <p className="mt-3 text-xs text-gray-500">{order.address}, {order.city} · {order.phone}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <section className="mt-8 max-w-lg bg-white rounded-2xl border border-gray-200 p-6 md:p-8">
            <h2 className="text-xl font-bold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
            <p className="mt-2 text-sm text-gray-500">Sign in to checkout and keep your order history in one place.</p>
            {(authError || error) && <p role="alert" className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">{error || authError}</p>}
            <form onSubmit={submit} className="mt-5 space-y-4">
              {mode === 'register' && <label className="block text-sm font-semibold">Full name
                <input required minLength={2} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} autoComplete="name" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3" />
              </label>}
              {mode === 'register' && <label className="block text-sm font-semibold">Phone
                <input type="tel" maxLength={50} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} autoComplete="tel" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3" />
              </label>}
              {mode === 'register' && <label className="block text-sm font-semibold">City
                <input maxLength={120} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} autoComplete="address-level2" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3" />
              </label>}
              <label className="block text-sm font-semibold">Email
                <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} autoComplete="email" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3" />
              </label>
              <label className="block text-sm font-semibold">Password
                <input required type="password" minLength={mode === 'register' ? 10 : undefined} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3" />
                {mode === 'register' && <span className="mt-1 block text-xs text-gray-500">Use at least 10 characters (up to 72 UTF-8 bytes).</span>}
              </label>
              {mode === 'register' && <SignupCaptcha key={challenge} />}
              <button disabled={submitting} className="w-full rounded-lg bg-[#D4AF37] py-3 text-sm font-bold text-black disabled:opacity-60">{submitting ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
            </form>
            <p className="mt-5 text-sm text-gray-600">
              {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
              <button type="button" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }} className="font-bold text-[#8a6a13] underline">
                {mode === 'login' ? 'Create an account' : 'Sign in'}
              </button>
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
