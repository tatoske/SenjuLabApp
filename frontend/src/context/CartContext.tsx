import React, { createContext, useContext, useEffect, useState } from "react";
import type { Product, PromoItem } from "@/data/catalog";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  cart: CartItem[];
  appliedPromo: PromoItem | null;
  addToCart: (product: Product) => void;
  updateCartQuantity: (productId: string, delta: number) => void;
  clearCart: () => void;
  setAppliedPromo: (promo: PromoItem | null) => void;
}

const CART_KEY = "senjulab_cart_v1";

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [appliedPromo, setAppliedPromo] = useState<PromoItem | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    const handleLogout = () => {
      setCart([]);
      setAppliedPromo(null);
      try {
        localStorage.removeItem(CART_KEY);
      } catch {
        // Ignore storage errors
      }
    };
    window.addEventListener("senju:logout", handleLogout);
    return () => window.removeEventListener("senju:logout", handleLogout);
  }, []);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(i.quantity + 1, product.stock) }
            : i,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: Math.min(i.quantity + delta, i.product.stock) }
            : i,
        )
        .filter((i) => i.quantity > 0),
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedPromo(null);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        appliedPromo,
        addToCart,
        updateCartQuantity,
        clearCart,
        setAppliedPromo,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart debe usarse dentro de CartProvider");
  }
  return ctx;
}
