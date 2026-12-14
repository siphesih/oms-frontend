import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { InventoryItem } from '../api/types';
import { useAuth } from '../auth/AuthContext';

// A cart line keeps a copy of the catalogue data it was added with. Prices here are only a
// preview: the Order Service charges the price at the moment the order is placed.
export interface CartLine {
  itemId: number;
  itemName: string;
  price: number;
  stockQuantity: number;
  quantity: number;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  total: number;
  quantityOf(itemId: number): number;
  add(item: InventoryItem, quantity?: number): void;
  setQuantity(itemId: number, quantity: number): void;
  remove(itemId: number): void;
  clear(): void;
  // Refresh names, prices and stock from a fresh catalogue load, trimming quantities to what's left
  syncWithInventory(items: InventoryItem[]): void;
}

const CartContext = createContext<CartContextValue | null>(null);

const KEY_PREFIX = 'oms.cart.';
const keyFor = (customerId: number) => `${KEY_PREFIX}${customerId}`;

function load(customerId: number | null): CartLine[] {
  if (customerId === null) return [];
  try {
    const raw = sessionStorage.getItem(keyFor(customerId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    return [];
  }
}

function clearAllCarts() {
  for (let i = sessionStorage.length - 1; i >= 0; i--) {
    const key = sessionStorage.key(i);
    if (key?.startsWith(KEY_PREFIX)) sessionStorage.removeItem(key);
  }
}

const clamp = (quantity: number, stock: number) => Math.max(0, Math.min(Math.floor(quantity), stock));

// One cart per logged-in customer, kept in sessionStorage so a page reload doesn't empty it
export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const customerId = user?.customerId ?? null;

  const [owner, setOwner] = useState<number | null>(customerId);
  const [lines, setLines] = useState<CartLine[]>(() => load(customerId));

  // A different user (or none) means a different cart. Adjusting state while rendering is
  // React's recommended way to reset state when an input changes.
  if (owner !== customerId) {
    setOwner(customerId);
    setLines(load(customerId));
  }

  useEffect(() => {
    if (owner === null) clearAllCarts(); // logged out: don't leave a cart behind in the tab
    else sessionStorage.setItem(keyFor(owner), JSON.stringify(lines));
  }, [owner, lines]);

  const add = useCallback((item: InventoryItem, quantity = 1) => {
    setLines((current) => {
      const existing = current.find((l) => l.itemId === item.itemId);
      if (existing) {
        const next = clamp(existing.quantity + quantity, item.stockQuantity);
        return current.map((l) =>
          l.itemId === item.itemId
            ? { ...l, quantity: next, price: item.price, itemName: item.itemName, stockQuantity: item.stockQuantity }
            : l,
        );
      }
      const qty = clamp(quantity, item.stockQuantity);
      if (qty === 0) return current;
      return [
        ...current,
        { itemId: item.itemId, itemName: item.itemName, price: item.price, stockQuantity: item.stockQuantity, quantity: qty },
      ];
    });
  }, []);

  const setQuantity = useCallback((itemId: number, quantity: number) => {
    setLines((current) =>
      current
        .map((l) => (l.itemId === itemId ? { ...l, quantity: clamp(quantity, l.stockQuantity) } : l))
        .filter((l) => l.quantity > 0),
    );
  }, []);

  const remove = useCallback((itemId: number) => {
    setLines((current) => current.filter((l) => l.itemId !== itemId));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const syncWithInventory = useCallback((items: InventoryItem[]) => {
    const byId = new Map(items.map((i) => [i.itemId, i]));
    setLines((current) => {
      let changed = false;
      const next = current
        .map((l) => {
          const item = byId.get(l.itemId);
          if (!item) return l;
          const quantity = clamp(l.quantity, item.stockQuantity);
          if (quantity === l.quantity && item.price === l.price && item.stockQuantity === l.stockQuantity && item.itemName === l.itemName) {
            return l;
          }
          changed = true;
          return { ...l, itemName: item.itemName, price: item.price, stockQuantity: item.stockQuantity, quantity };
        })
        .filter((l) => l.quantity > 0);
      return changed || next.length !== current.length ? next : current;
    });
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const quantities = new Map(lines.map((l) => [l.itemId, l.quantity]));
    return {
      lines,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      total: lines.reduce((sum, l) => sum + l.price * l.quantity, 0),
      quantityOf: (itemId) => quantities.get(itemId) ?? 0,
      add,
      setQuantity,
      remove,
      clear,
      syncWithInventory,
    };
  }, [lines, add, setQuantity, remove, clear, syncWithInventory]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
