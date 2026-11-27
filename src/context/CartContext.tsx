import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, MenuItem, PromoItem } from '../types/restoku';

interface CartContextValue {
  items: CartItem[];
  notes: string;
  setNotes: (value: string) => void;
  appliedPromo: PromoItem | null;
  promoError: string | null;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  addToCart: (menuItem: MenuItem, quantity?: number) => void;
  updateQuantity: (menuItemId: number, delta: number) => void;
  removeItem: (menuItemId: number) => void;
  clearCart: () => void;
  applyPromoCode: (code: string) => Promise<boolean>;
  removePromo: () => void;
}

const CART_STORAGE_KEY = 'restoku_cart_v1';

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.items)) return parsed.items;
      }
    } catch {
      // ignore invalid storage
    }
    return [];
  });

  const [notes, setNotes] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return typeof parsed.notes === 'string' ? parsed.notes : '';
      }
    } catch {
      // ignore
    }
    return '';
  });

  const [appliedPromo, setAppliedPromo] = useState<PromoItem | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items, notes }));
    } catch {
      // ignore quota error
    }
  }, [items, notes]);

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const effectivePrice = item.menuItem.promoPrice ?? item.menuItem.price;
      return sum + effectivePrice * item.quantity;
    }, 0);
  }, [items]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const discountAmount = useMemo(() => {
    if (!appliedPromo || subtotal < appliedPromo.minOrder) return 0;
    return Math.round((subtotal * appliedPromo.discountPercent) / 100);
  }, [appliedPromo, subtotal]);

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round(discountedSubtotal * 0.1);
  const totalAmount = discountedSubtotal + taxAmount;

  const addToCart = useCallback((menuItem: MenuItem, quantity = 1) => {
    if (!menuItem.isAvailable) return;
    setItems((prev) => {
      const existing = prev.find((entry) => entry.menuItem.id === menuItem.id);
      if (existing) {
        return prev.map((entry) =>
          entry.menuItem.id === menuItem.id
            ? { ...entry, menuItem, quantity: Math.min(99, entry.quantity + quantity) }
            : entry
        );
      }
      return [...prev, { menuItem, quantity }];
    });
  }, []);

  const updateQuantity = useCallback((menuItemId: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((entry) =>
          entry.menuItem.id === menuItemId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((menuItemId: number) => {
    setItems((prev) => prev.filter((entry) => entry.menuItem.id !== menuItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setNotes('');
    setAppliedPromo(null);
    setPromoError(null);
  }, []);

  const applyPromoCode = useCallback(
    async (code: string) => {
      setPromoError(null);
      try {
        const res = await fetch('/api/promos/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, subtotal }),
        });
        const data = await res.json();
        if (!res.ok) {
          setPromoError(data.error || 'Kode promo tidak berlaku.');
          setAppliedPromo(null);
          return false;
        }
        setAppliedPromo(data.promo);
        return true;
      } catch {
        setPromoError('Gagal memverifikasi kode promo.');
        return false;
      }
    },
    [subtotal]
  );

  const removePromo = useCallback(() => {
    setAppliedPromo(null);
    setPromoError(null);
  }, []);

  return (
    <CartContext.Provider
      value={{
        items,
        notes,
        setNotes,
        appliedPromo,
        promoError,
        isCartOpen,
        setIsCartOpen,
        itemCount,
        subtotal,
        discountAmount,
        taxAmount,
        totalAmount,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        applyPromoCode,
        removePromo,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
