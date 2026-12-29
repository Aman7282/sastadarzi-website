import {ProductTags} from '../components/ProductGallery';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, ArrowRight } from 'lucide-react';
import { api, listValue } from '../shop/api';
import { formatPrice } from '../shop/format';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [categoryError, setCategoryError] = useState('');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const selectedCategory = searchParams.get('category') || '';

  useEffect(() => {
    api('/categories')
      .then(({ categories: result }) => setCategories(result))
      .catch((requestError) => setCategoryError(requestError.message));
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (selectedCategory) params.set('category', selectedCategory);
      if (search.trim()) params.set('q', search.trim());
      try {
        const { products: result } = await api(`/products${params.size ? `?${params}` : ''}`);
        if (active) setProducts(result);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [selectedCategory, search]);

  const chooseCategory = (category) => {
    const next = new URLSearchParams(searchParams);
    if (category) next.set('category', category);
    else next.delete('category');
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-gray-900 pt-28 pb-20">
      <section className="max-w-7xl mx-auto px-6">
        <div className="rounded-3xl bg-[#1a1a1a] text-white px-7 py-12 md:px-12 md:py-16 relative overflow-hidden">
          <div className="absolute -right-20 -top-32 w-96 h-96 rounded-full bg-[#D4AF37]/20 blur-3xl" />
          <div className="relative max-w-2xl">
            <p className="text-xs uppercase tracking-[0.3em] text-[#D4AF37] font-bold">SastaDarzi Store</p>
            <h1 className="mt-4 text-4xl md:text-6xl font-bold font-serif">Made to wear. Ready to love.</h1>
            <p className="mt-4 text-gray-300 max-w-xl">Browse our curated outfits and handcrafted pieces. Choose cash on delivery or bank transfer at checkout.</p>
          </div>
        </div>

        <div className="mt-9 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => chooseCategory('')} className={`rounded-full border px-4 py-2 text-sm font-semibold ${!selectedCategory ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white' : 'bg-white border-gray-200 hover:border-[#D4AF37]'}`}>All products</button>
            {categories.map((category) => (
              <button key={category.id} type="button" onClick={() => chooseCategory(category.slug)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${selectedCategory === category.slug ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white' : 'bg-white border-gray-200 hover:border-[#D4AF37]'}`}>
                {category.name}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 w-full lg:max-w-sm focus-within:border-[#D4AF37]">
            <Search className="w-4 h-4 text-gray-500" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search outfits..." className="w-full outline-none text-sm bg-transparent" />
          </label>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 mt-10">
        {categoryError && <p role="status" className="mb-4 text-xs text-gray-500">Product categories could not be loaded.</p>}
        {error && <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {loading ? (
          <p className="py-16 text-center text-gray-500">Loading the collection...</p>
        ) : products.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => {
              const images = listValue(product.images);
              return (
                <Link key={product.id} to={`/shop/${product.slug}`} className="group bg-white rounded-2xl overflow-hidden border border-gray-200 hover:border-[#D4AF37] hover:shadow-xl transition">
                  <div className="aspect-[4/5] bg-gray-100 overflow-hidden relative">
                    {images[0] ? <img src={images[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" /> : <div className="w-full h-full flex items-center justify-center text-gray-400"><ShoppingBag className="w-12 h-12" /></div>}
                    {product.stock < 1 && <span className="absolute top-3 left-3 bg-black/80 text-white text-xs rounded-full px-3 py-1">Sold out</span>}
                    {product.featured && <span className="absolute top-3 right-3 bg-[#D4AF37] text-black text-xs font-bold rounded-full px-3 py-1">Featured</span>}
                  </div>
                  <div className="p-5">
                    <p className="text-xs uppercase tracking-wider text-gray-500">{product.categoryName || 'Collection'}</p>
                    <h2 className="font-bold text-lg mt-1 group-hover:text-[#9b7713]">{product.name}</h2>
                    <ProductTags product={product}/>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-bold">
                        {formatPrice(product.price)}
                        {Number(product.compareAtPrice) > Number(product.price) && <span className="ml-2 text-xs font-normal text-gray-400 line-through">{formatPrice(product.compareAtPrice)}</span>}
                      </span>
                      <span className="text-xs text-gray-500 flex items-center gap-1">View item <ArrowRight className="w-3 h-3" /></span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center rounded-2xl border border-dashed border-gray-300 bg-white py-20 px-6">
            <ShoppingBag className="w-10 h-10 mx-auto text-[#D4AF37]" />
            <h2 className="mt-4 text-xl font-bold">No products found</h2>
            <p className="mt-2 text-sm text-gray-500">Try another search or check back soon for new pieces.</p>
          </div>
        )}
      </section>
    </div>
  );
}
