import { describe, expect, it } from "vitest";
import { cartTotals, type ShopState } from "@/features/storefront/store";
import { formatPrice } from "@/features/storefront/catalog";

const state = (id: string, quantity: number, coupon = ""): ShopState => ({
  cart: [{ id, quantity, option: "Preview" }],
  wishlist: [], recent: [], address: null, coupon,
});

describe("local preview cart amounts", () => {
  it("keeps the full paise amount when applying a percentage coupon", () => {
    expect(cartTotals(state("teddy", 2, "LITTLE10"))).toMatchObject({
      subtotal: 1598, couponDiscount: 159.8, shipping: 0, total: 1438.2, count: 2,
    });
    expect(formatPrice(1438.2)).toBe("₹1,438.20");
  });
  it("caps the preview coupon and applies the delivery threshold", () => {
    expect(cartTotals(state("jeep", 1, "LITTLE10"))).toMatchObject({ couponDiscount: 500, shipping: 0, total: 12499 });
    expect(cartTotals(state("teddy", 1))).toMatchObject({ shipping: 49, total: 848 });
  });
  it("does not apply an unknown coupon", () => {
    expect(cartTotals(state("teddy", 1, "UNKNOWN")).couponDiscount).toBe(0);
  });
  it("does not add delivery charges to an empty cart", () => {
    const empty = { ...state("teddy", 1), cart: [] };
    expect(cartTotals(empty)).toMatchObject({ total: 0, shipping: 0, count: 0 });
  });
});
