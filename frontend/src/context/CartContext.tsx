import React, { createContext, useContext, useEffect, useState } from 'react';
import { trackAddToCart } from '@/lib/analytics';
import { getEffectivePrice } from '@/lib/utils';
import type { CartItem, Product } from '@/types';

const CART_STORAGE_KEY = 'digital_store_cart_v1';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalPaise: number;
  discountPaise: number;
  totalPaise: number;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  itemCount: 0,
  subtotalPaise: 0,
  discountPaise: 0,
  totalPaise: 0,
  addItem: () => {},
  removeItem: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addItem = (product: Product, quantity = 1) => {
    if (!product.price || product.price <= 0) return;
    const safeQty = product.allow_multiple_quantity ? Math.max(1, quantity) : 1;

    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (!product.allow_multiple_quantity) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + safeQty } : i
        );
      }
      return [...prev, { product, quantity: safeQty }];
    });

    trackAddToCart(product, safeQty);
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.product.id !== productId) return i;
        const clamped = i.product.allow_multiple_quantity ? Math.min(50, quantity) : 1;
        return { ...i, quantity: clamped };
      })
    );
  };

  const clearCart = () => setItems([]);

  const subtotalPaise = items.reduce(
    (sum, i) => sum + (i.product.price ?? 0) * i.quantity,
    0
  );
  const totalPaise = items.reduce(
    (sum, i) => sum + getEffectivePrice(i.product.price, i.product.sale_price) * i.quantity,
    0
  );
  const discountPaise = Math.max(0, subtotalPaise - totalPaise);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotalPaise,
        discountPaise,
        totalPaise,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
