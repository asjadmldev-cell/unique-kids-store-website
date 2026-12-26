"use client";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { products, type Product } from "./catalog";

const addressSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  line1: z.string(),
  city: z.string(),
  state: z.string(),
  pincode: z.string(),
});
const stateSchema = z.object({
  cart: z
    .array(
      z.object({
        id: z.string(),
        option: z.string(),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .max(100),
  wishlist: z.array(z.string()).max(100),
  recent: z.array(z.string()).max(12),
  address: addressSchema.nullable(),
  coupon: z.string(),
});
export type Address = z.infer<typeof addressSchema>;
export type ShopState = z.infer<typeof stateSchema>;
const initial: ShopState = {
  cart: [],
  wishlist: [],
  recent: [],
  address: null,
  coupon: "",
};
let state = initial;
let loaded = false;
const listeners = new Set<() => void>();
const storageKey = "ukz-design-preview-v1";
function read() {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    try {
      const parsed = stateSchema.safeParse(
        JSON.parse(localStorage.getItem(storageKey) || "null"),
      );
      if (parsed.success)
        state = {
          ...parsed.data,
          cart: parsed.data.cart.filter((item) => item.id.length > 0),
          wishlist: parsed.data.wishlist.filter((id) => id.length > 0),
        };
    } catch {
      /* Storage may be disabled. Continue in memory. */
    }
  }
  return state;
}
function update(change: (previous: ShopState) => ShopState) {
  state = change(read());
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    /* In-memory shopping still works. */
  }
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey) {
      loaded = false;
      state = initial;
      read();
      listeners.forEach((fn) => fn());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
export function useShop() {
  return useSyncExternalStore(subscribe, read, () => initial);
}
export const shopActions = {
  add: (id: string, option: string, quantity = 1) =>
    update((s) => {
      if (!id.length || !Number.isInteger(quantity) || quantity < 1) return s;
      const existing = s.cart.find((i) => i.id === id && i.option === option);
      return {
        ...s,
        cart: existing
          ? s.cart.map((i) =>
              i === existing
                ? { ...i, quantity: Math.min(10, i.quantity + quantity) }
                : i,
            )
          : [...s.cart, { id, option, quantity: Math.min(10, quantity) }],
      };
    }),
  quantity: (id: string, option: string, quantity: number) =>
    update((s) => ({
      ...s,
      cart: s.cart.map((i) =>
        i.id === id && i.option === option
          ? { ...i, quantity: Math.min(10, Math.max(1, quantity)) }
          : i,
      ),
    })),
  remove: (id: string, option: string) =>
    update((s) => ({
      ...s,
      cart: s.cart.filter((i) => !(i.id === id && i.option === option)),
    })),
  wishlist: (id: string) =>
    update((s) => ({
      ...s,
      wishlist: s.wishlist.includes(id)
        ? s.wishlist.filter((x) => x !== id)
        : [...s.wishlist, id],
    })),
  saveForLater: (id: string, option: string) =>
    update((s) => ({
      ...s,
      cart: s.cart.filter((i) => !(i.id === id && i.option === option)),
      wishlist: s.wishlist.includes(id) ? s.wishlist : [...s.wishlist, id],
    })),
  view: (id: string) =>
    update((s) => ({
      ...s,
      recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 12),
    })),
  address: (address: Address) => update((s) => ({ ...s, address })),
  coupon: (coupon: string) => update((s) => ({ ...s, coupon })),
  clearProfile: () => update((s) => ({ ...s, address: null })),
};
export function cartTotals(state: ShopState, catalogue: Product[] = products) {
  const subtotalPaise = state.cart.reduce(
    (sum, item) =>
      sum +
      (catalogue.find((p) => p.id === item.id)?.price || 0) *
        100 *
        item.quantity,
    0,
  );
  const mrpPaise = state.cart.reduce(
    (sum, item) =>
      sum +
      (catalogue.find((p) => p.id === item.id)?.mrp || 0) * 100 * item.quantity,
    0,
  );
  const couponPaise =
    state.coupon === "LITTLE10"
      ? Math.min(Math.round(subtotalPaise / 10), 50000)
      : 0;
  const shippingPaise =
    subtotalPaise === 0 || subtotalPaise >= 99900 ? 0 : 4900;
  return {
    subtotal: subtotalPaise / 100,
    mrp: mrpPaise / 100,
    couponDiscount: couponPaise / 100,
    shipping: shippingPaise / 100,
    total: (subtotalPaise - couponPaise + shippingPaise) / 100,
    count: state.cart.reduce((sum, i) => sum + i.quantity, 0),
  };
}
