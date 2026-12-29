import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { api } from '../shop/api';
import { useShop } from '../shop/useShop';
import { formatPrice } from '../shop/format';

const WHATSAPP_PHONE = '923158212978';

export default function CartPage() {
  const {
    cart, cartCount, cartSubtotal, cartNotice, user, authLoading,
    setQuantity, removeFromCart, clearCart,
  } = useShop();
  const [delivery, setDelivery] = useState({ paymentMethod:'cod', phone: '', address: '', city: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);

  const submitOrder = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { order } = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            size: item.size,
          })),
          ...delivery,
        }),
      });
      setCompletedOrder(order);
      clearCart();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    const bank=completedOrder.paymentMethod==='bank_transfer';
    const message = encodeURIComponent(
      `Hello SastaDarzi, I placed order ${completedOrder.orderNumber} for ${formatPrice(completedOrder.subtotal)} by ${bank?'bank transfer':'cash on delivery'}. Please confirm the total including delivery${bank?' and send me your bank details':''}.`,
    );
    return (
      <div className="min-h-[75vh] bg-[#f7f5ef] text-gray-900 px-6 pt-36 pb-20">
        <div className="max-w-xl mx-auto rounded-3xl bg-white border border-gray-200 shadow-xl p-8 md:p-12 text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-3xl">✓</div>
          <h1 className="mt-6 text-3xl font-bold font-serif">Order received</h1>
          <p className="mt-3 text-gray-600">Your order <strong>{completedOrder.orderNumber}</strong> was saved. We’ll confirm it and the delivery charge with you before dispatch.</p>
          <p className="mt-4 text-xl font-bold">{formatPrice(completedOrder.subtotal)} <span className="text-sm font-normal text-gray-500">+ delivery confirmed on WhatsApp</span></p>
          <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm">{bank?'Bank transfer pending. Confirm the final amount and bank details with our team on WhatsApp before paying. Include your order number with the transfer and share the receipt for verification.':'Cash on delivery. Pay the confirmed amount when your order arrives.'}</p>
          <a href={`https://wa.me/${WHATSAPP_PHONE}?text=${message}`} target="_blank" rel="noreferrer" className="mt-7 inline-flex w-full justify-center rounded-lg bg-green-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-green-700">{bank?'Request bank details on WhatsApp':'Confirm on WhatsApp'}</a>
          <Link to="/account" className="mt-4 inline-block text-sm font-semibold text-[#9b7713]">View your order history</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-gray-900 pt-32 pb-20">
      <div className="max-w-6xl mx-auto px-6">
        <h1 className="text-3xl md:text-4xl font-bold font-serif">Your shopping bag <span className="text-gray-500 text-xl">({cartCount})</span></h1>
        {cartNotice && <p role="status" className="mt-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">{cartNotice}</p>}
        {!cart.length ? (
          <div className="mt-8 rounded-2xl bg-white border border-gray-200 py-16 px-6 text-center">
            <ShoppingBag className="w-12 h-12 mx-auto text-[#D4AF37]" />
            <h2 className="mt-4 text-xl font-bold">Your bag is empty</h2>
            <p className="mt-2 text-sm text-gray-500">Explore the collection and add something special.</p>
            <Link to="/shop" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1a1a1a] px-5 py-3 text-sm font-bold text-white">Browse shop <ArrowRight className="w-4 h-4" /></Link>
          </div>
        ) : (
          <div className="mt-8 grid lg:grid-cols-[1fr_380px] gap-8 items-start">
            <div className="space-y-4">
              {cart.map((item) => (
                <article key={item.key} className="bg-white rounded-2xl border border-gray-200 p-4 md:p-5 flex gap-4">
                  <Link to={`/shop/${item.slug}`} className="w-24 h-28 md:w-32 md:h-36 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                    {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/shop/${item.slug}`} className="font-bold text-lg hover:text-[#9b7713]">{item.name}</Link>
                    <p className="mt-1 text-sm text-gray-500">{item.size ? `Size: ${item.size}` : ''}</p>
                    <p className="mt-2 font-semibold">{formatPrice(item.price)}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center border border-gray-300 rounded-lg">
                        <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(item.key, item.quantity - 1)} className="p-2"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                        <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(item.key, item.quantity + 1)} className="p-2"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                      <button type="button" onClick={() => removeFromCart(item.key)} className="text-gray-500 hover:text-red-700 flex items-center gap-1 text-xs font-semibold"><Trash2 className="w-4 h-4" /> Remove</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <aside className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="text-xl font-bold">Checkout</h2>
              <div className="mt-5 flex justify-between text-sm"><span>Subtotal</span><strong>{formatPrice(cartSubtotal)}</strong></div>
              <div className="mt-3 flex justify-between text-sm text-gray-500"><span>Delivery</span><span>Confirmed before dispatch</span></div>
              <p className="mt-4 text-xs leading-5 text-gray-500">We’ll contact you to confirm your order and the delivery charge.</p>

              {authLoading ? (
                <p className="mt-6 text-sm text-gray-500">Checking your account...</p>
              ) : !user ? (
                <div className="mt-6">
                  <p className="text-sm text-gray-600">Sign in or create an account to place your order and track it later.</p>
                  <Link to="/account?redirect=%2Fcheckout" className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-bold text-black">Sign in to checkout <ArrowRight className="w-4 h-4" /></Link>
                </div>
              ) : (
                <form onSubmit={submitOrder} className="mt-6 space-y-3">
                  <p className="text-sm text-gray-600">Ordering as <strong>{user.name}</strong> ({user.email})</p>
                  <label className="block text-xs font-semibold">Phone number
                    <input required value={delivery.phone} onChange={(event) => setDelivery({ ...delivery, phone: event.target.value })} placeholder="+92 3XX XXXXXXX" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold">Delivery address
                    <textarea required minLength={8} value={delivery.address} onChange={(event) => setDelivery({ ...delivery, address: event.target.value })} placeholder="House, street, area" rows="2" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold">City
                    <input required value={delivery.city} onChange={(event) => setDelivery({ ...delivery, city: event.target.value })} placeholder="Lahore" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm" />
                  </label>
                  <label className="block text-xs font-semibold">Order notes <span className="font-normal text-gray-500">(optional)</span>
                    <textarea value={delivery.notes} onChange={(event) => setDelivery({ ...delivery, notes: event.target.value })} rows="2" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm" />
                  </label>
                  <fieldset className="space-y-2 pt-2">
                    <legend className="font-bold text-sm">Payment method</legend>
                    {['cod','bank_transfer'].map(method=><label key={method} className={'block cursor-pointer rounded-xl border p-3 text-sm '+(delivery.paymentMethod===method?'bg-amber-50 border-amber-500':'border-gray-200')}>
                      <input name="paymentMethod" className="mr-2 accent-amber-700" type="radio" checked={delivery.paymentMethod===method} value={method} onChange={()=>setDelivery({...delivery,paymentMethod:method})}/>
                      {method==='cod'?'Cash on delivery (COD)':'Bank transfer'}
                      <span className="block ml-5 mt-1 text-xs text-gray-600">{method==='cod'?'Pay when your order arrives.':'After placing the order, confirm the total and bank details on WhatsApp.'}</span>
                    </label>)}
                  </fieldset>
                  {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                  <button disabled={submitting} className="w-full rounded-lg bg-[#D4AF37] px-5 py-3.5 text-sm font-bold text-black hover:bg-yellow-500 disabled:opacity-60">{submitting ? 'Placing order...' : 'Place order'}</button>
                </form>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
