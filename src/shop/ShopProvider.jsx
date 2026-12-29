import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, listValue } from './api';
import { ShopContext } from './ShopContext.js';

const CART_STORAGE_KEY = 'sastadarzi-shop-cart';

function readStoredCart() {
  let stored;
  try {
    stored = window.localStorage.getItem(CART_STORAGE_KEY);
  } catch (error) {
    console.error('Unable to access the saved shopping cart.', error);
    return { items: [], error: 'This browser could not access saved cart storage. Your cart will last for this visit.' };
  }
  if (!stored) return { items: [], error: '' };
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.some((item) => (
      !Number.isInteger(item.productId)
      || !Number.isInteger(item.quantity)
      || item.quantity < 1
      || item.quantity > 10
      || !Number.isInteger(item.stock)
      || item.stock < item.quantity
      || typeof item.key !== 'string'
      || typeof item.slug !== 'string'
      || typeof item.name !== 'string'
      || !Number.isFinite(item.price)
      || item.price < 0
      || typeof item.image !== 'string'
      || typeof item.size !== 'string'
    ))) {
      return { items: [], error: 'Your saved cart could not be read. It has been cleared.' };
    }
    return { items: parsed, error: '' };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { items: [], error: 'Your saved cart was damaged and has been cleared.' };
    }
    throw error;
  }
}

export default function ShopProvider({ children }) {
  const [storedCart] = useState(readStoredCart);
  const [cart, setCart] = useState(storedCart.items);
  const cartRef = useRef(storedCart.items);
  const [cartNotice, setCartNotice] = useState(storedCart.error);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const updateCart = useCallback((mutate) => {
    const nextCart = mutate(cartRef.current);
    cartRef.current = nextCart;
    setCart(nextCart);
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextCart));
    } catch (error) {
      setCartNotice('Your cart is available for this visit but could not be saved in this browser.');
      console.error('Unable to save the shopping cart.', error);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api('/auth/me')
      .then(({ user: currentUser }) => {
        if (active) {
          setUser(currentUser);
          setAuthError('');
        }
      })
      .catch((error) => {
        if (active && error.status !== 401) {
          setAuthError(error.message);
          console.error('Unable to verify the current account.', error);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => { active = false; };
  }, []);

  const signIn = useCallback(async (email, password, adminOnly = false) => {
    const result = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, adminOnly }),
    });
    setUser(result.user);
    setAuthError('');
    return result.user;
  }, []);

  const register = useCallback(async (name, email, phone, city, password, fields) => {
    const result = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, city, password,
        captchaId: fields.get('captchaId'), captchaAnswer: fields.get('captchaAnswer') }),
    });
    setUser(result.user);
    setAuthError('');
    return result.user;
  }, []);

  const signOut = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
    setAuthError('');
  }, []);

  const addToCart = useCallback((product, quantity, size) => {
    if (product.stock < 1) throw new Error('This item is out of stock.');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) throw new Error('You can add up to 10 of this item at a time.');
    const image = listValue(product.images)[0] || '';
    const itemKey = `${product.id}:${size || ''}`;
    setCartNotice('');
    updateCart((items) => {
      const currentQuantity = items
        .filter((item) => item.productId === Number(product.id))
        .reduce((total, item) => total + item.quantity, 0);
      if (currentQuantity + quantity > product.stock) {
        throw new Error(`Only ${product.stock} of this item are currently in stock.`);
      }
      const existing = items.find((item) => item.key === itemKey);
      if (existing) {
        return items.map((item) => (
          item.key === itemKey ? { ...item, quantity: item.quantity + quantity } : item
        ));
      }
      return [...items, {
        key: itemKey,
        productId: Number(product.id),
        slug: product.slug,
        name: product.name,
        price: Number(product.price),
        image,
        size: size || '',
        quantity,
        stock: Number(product.stock),
      }];
    });
  }, [updateCart]);

  const setQuantity = useCallback((key, quantity) => {
    updateCart((items) => items.map((item) => (
      item.key === key
        ? { ...item, quantity: Math.max(1, Math.min(Number(quantity) || 1, item.stock, 10)) }
        : item
    )));
  }, [updateCart]);

  const removeFromCart = useCallback((key) => {
    updateCart((items) => items.filter((item) => item.key !== key));
  }, [updateCart]);

  const clearCart = useCallback(() => updateCart(() => []), [updateCart]);

  const value = useMemo(() => ({
    cart,
    cartCount: cart.reduce((total, item) => total + item.quantity, 0),
    cartSubtotal: cart.reduce((total, item) => total + item.price * item.quantity, 0),
    cartNotice,
    user,
    authLoading,
    authError,
    signIn,
    register,
    signOut,
    addToCart,
    setQuantity,
    removeFromCart,
    clearCart,
  }), [
    cart, cartNotice, user, authLoading, authError,
    signIn, register, signOut, addToCart, setQuantity, removeFromCart, clearCart,
  ]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
