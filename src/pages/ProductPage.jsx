import ContentHead from '../components/ContentHead';
import {parseDetails} from '../../shared/content';
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { api, listValue } from '../shop/api';
import { useShop } from '../shop/useShop';
import { formatPrice } from '../shop/format';

export default function ProductPage() {
  const { slug } = useParams();
  const { addToCart } = useShop();
  const [productData, setProductData] = useState({ slug: '', product: null, error: '' });
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    api(`/products/${encodeURIComponent(slug)}`)
      .then(({ product: result }) => {
        if (active) {
          setProductData({ slug, product: result, error: '' });
          setSelectedSize(listValue(result.sizes)[0] || '');
        }
      })
      .catch((requestError) => {
        if (active) setProductData({ slug, product: null, error: requestError.message });
      });
    return () => { active = false; };
  }, [slug]);

  const product = productData.slug === slug ? productData.product : null;
  const error = productData.slug === slug ? productData.error : '';
  const loading = productData.slug !== slug;

  if (loading) return <div className="min-h-[65vh] flex items-center justify-center text-gray-500">Loading product...</div>;
  if (error || !product) {
    return (
      <div className="min-h-[65vh] px-6 flex flex-col gap-4 items-center justify-center text-center">
        <p role="alert" className="text-red-700">{error || 'Product not found.'}</p>
        <Link to="/shop" className="text-sm font-bold text-[#9b7713]">Back to shop</Link>
      </div>
    );
  }

  const d=parseDetails(product.details);
  const images = listValue(product.images);
  const sizes = listValue(product.sizes);
  const addItem = () => {
    setError('');
    setMessage('');
    if (sizes.length && !selectedSize) {
      setError('Choose a size before adding this item to your bag.');
      return;
    }
    try {
      addToCart(product, quantity, selectedSize);
      setMessage(`${product.name} added to your bag.`);
    } catch (addError) {
      setError(addError.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-gray-900 pt-28 pb-20">
      <ContentHead item={product} />
      <div className="max-w-6xl mx-auto px-6">
        <Link to="/shop" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-black"><ArrowLeft className="w-4 h-4" /> Back to shop</Link>
        <div className="grid md:grid-cols-2 gap-10 lg:gap-16 mt-7">
          <div className="space-y-4">
            <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-white border border-gray-200">
              {images[0] ? <img src={images[0]} alt={d.alt || product.name} className="w-full h-full object-cover" /> : <div className="h-full flex items-center justify-center text-gray-400"><ShoppingBag className="w-16 h-16" /></div>}
            </div>
            {images.length > 1 && <div className="grid grid-cols-4 gap-3">{images.slice(1).map((image) => <img key={image} src={image} alt="" className="aspect-square object-cover rounded-lg border border-gray-200" />)}</div>}
          </div>
          <div className="py-2 md:py-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#9b7713] font-bold">{product.categoryName || 'SastaDarzi Collection'}</p>
            <h1 className="mt-3 text-3xl md:text-5xl font-bold font-serif">{product.name}</h1>
            <p className="mt-5 text-2xl font-bold">
              {formatPrice(product.price)}
              {Number(product.compareAtPrice) > Number(product.price) && <span className="ml-3 text-base font-normal text-gray-400 line-through">{formatPrice(product.compareAtPrice)}</span>}
            </p>
            <p className={`mt-2 text-sm ${product.stock > 0 ? 'text-green-700' : 'text-red-700'}`}>{product.stock > 0 ? `${product.stock} in stock` : 'Currently out of stock'}</p>
            <p className="mt-7 text-gray-600 leading-7 whitespace-pre-line">{product.description}</p>
            <dl className="mt-5 text-sm divide-y divide-stone-200">
              {Object.entries({SKU:product.sku,Brand:d.brand,Material:d.material,Colour:d.color,Fit:d.fit,MPN:d.mpn,Care:d.care,Delivery:d.delivery,Returns:d.returns}).filter(([,v])=>v).map(([k,v])=>
                <div key={k} className="grid grid-cols-3 py-3 gap-3"><dt className="font-semibold">{k}</dt><dd className="col-span-2 whitespace-pre-line">{v}</dd></div>)}
            </dl>

            {sizes.length > 0 && (
              <fieldset className="mt-8">
                <legend className="text-sm font-bold mb-3">Select size</legend>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((size) => (
                    <button key={size} type="button" onClick={() => setSelectedSize(size)} className={`min-w-12 px-4 py-2.5 rounded-lg border text-sm font-semibold ${selectedSize === size ? 'bg-[#1a1a1a] text-white border-[#1a1a1a]' : 'bg-white border-gray-300 hover:border-[#D4AF37]'}`}>{size}</button>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="mt-8 flex items-center gap-4">
              <div className="flex items-center border border-gray-300 rounded-lg bg-white">
                <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="p-3"><Minus className="w-4 h-4" /></button>
                <span className="w-8 text-center font-bold">{quantity}</span>
                <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => Math.min(product.stock, 10, value + 1))} className="p-3"><Plus className="w-4 h-4" /></button>
              </div>
              <button type="button" disabled={product.stock < 1} onClick={addItem} className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3.5 text-sm font-bold text-black hover:bg-yellow-500 disabled:cursor-not-allowed disabled:opacity-50">
                <ShoppingBag className="w-4 h-4" /> Add to bag
              </button>
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
            {message && <p role="status" className="mt-4 text-sm text-green-700">{message} <Link to="/cart" className="font-bold underline">View bag</Link></p>}
            <div className="mt-8 rounded-xl bg-white border border-gray-200 p-4 text-sm text-gray-600">
              Cash on delivery available. Delivery charges and timing are confirmed with you before dispatch.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
