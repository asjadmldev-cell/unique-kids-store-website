"use client";
import { useCatalog } from "@/features/storefront/catalog-context";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  LockKeyhole,
  Tag,
  Truck,
  X,
} from "lucide-react";
import { formatPrice } from "@/features/storefront/catalog";
import { cartTotals, shopActions, useShop } from "@/features/storefront/store";
import {
  Breadcrumbs,
  EmptyState,
  Price,
  ProductArt,
  ProductCard,
  Quantity,
  SectionHeading,
  useNotify,
} from "./common";

export function OrderSummary({ checkout = false }: { checkout?: boolean }) {
  const { products } = useCatalog();
  const state = useShop();
  const t = cartTotals(state, products);
  return (
    <aside className="order-summary">
      <h2>A bag full of happiness</h2>
      <div className="summary-row">
        <span>Product MRP ({t.count} items)</span>
        <strong>{formatPrice(t.mrp)}</strong>
      </div>
      <div className="summary-row">
        <span>Product savings</span>
        <strong className="saving">− {formatPrice(t.mrp - t.subtotal)}</strong>
      </div>
      {t.couponDiscount > 0 && (
        <div className="summary-row">
          <span>Preview coupon</span>
          <strong className="saving">− {formatPrice(t.couponDiscount)}</strong>
        </div>
      )}
      <div className="summary-row">
        <span>Illustrative delivery</span>
        <strong className={t.shipping === 0 ? "saving" : ""}>
          {t.shipping === 0 ? "FREE" : formatPrice(t.shipping)}
        </strong>
      </div>
      <div className="summary-row">
        <span>Tax</span>
        <span>Not calculated in preview</span>
      </div>
      <div className="summary-row summary-total">
        <span>Preview total</span>
        <strong>{formatPrice(t.total)}</strong>
      </div>
      <div className="summary-saving">
        A little saving of {formatPrice(t.mrp - t.subtotal + t.couponDiscount)}{" "}
        on sample prices
      </div>
      {!checkout && (
        <Link className="primary-button" href="/checkout">
          Continue to checkout <ArrowRight size={16} />
        </Link>
      )}
      <p className="summary-note">
        Design preview only. Prices, delivery & availability are illustrative.
        No order or payment will be created.
      </p>
    </aside>
  );
}
export function CartPage() {
  const { products } = useCatalog();
  const state = useShop();
  const t = cartTotals(state, products);
  const notify = useNotify();
  const [coupon, setCoupon] = useState(state.coupon);
  const [couponMessage, setCouponMessage] = useState("");
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs items={[{ label: "Your cart" }]} />
      <div className="cart-heading">
        <h1>
          Your bag of joy <span>({t.count} items)</span>
        </h1>
        <Link href="/products" className="text-link">
          <ArrowLeft size={15} /> Keep exploring
        </Link>
      </div>
      {state.cart.length ? (
        <div className="cart-layout">
          <div>
            <div className="shipping-progress">
              <Truck size={19} />
              <span>
                {t.subtotal >= 999 ? (
                  <>
                    <strong>
                      You’ve reached the preview free-delivery threshold!
                    </strong>
                  </>
                ) : (
                  <>
                    Add <strong>{formatPrice(999 - t.subtotal)}</strong> more
                    for illustrative free delivery.
                  </>
                )}
              </span>
              <div className="progress-track">
                <span
                  style={{
                    width: `${Math.min(100, (t.subtotal / 999) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div className="cart-items">
              {state.cart.map((item) => {
                const p = products.find((p) => p.id === item.id);
                if (!p) return null;
                return (
                  <article
                    className="cart-item"
                    key={`${item.id}-${item.option}`}
                  >
                    <Link href={`/products/${p.slug}`}>
                      <ProductArt
                        src={p.imageUrl}
                        index={p.image}
                        label={p.name}
                      />
                    </Link>
                    <div className="cart-item-info">
                      <Link href={`/products/${p.slug}`}>{p.name}</Link>
                      <small>
                        {p.brand} · {item.option} · {p.age}
                      </small>
                      <Price product={p} />
                      <div className="cart-item-controls">
                        <Quantity
                          value={item.quantity}
                          onChange={(n) =>
                            shopActions.quantity(item.id, item.option, n)
                          }
                        />
                        <button
                          onClick={() => {
                            shopActions.saveForLater(item.id, item.option);
                            notify(
                              "Moved to your wishlist for another little look",
                            );
                          }}
                        >
                          <Heart size={13} /> Save for later
                        </button>
                      </div>
                    </div>
                    <button
                      className="remove-item"
                      aria-label={`Remove ${p.name} from cart`}
                      onClick={() => {
                        shopActions.remove(item.id, item.option);
                        notify("Removed from your bag");
                      }}
                    >
                      <X size={16} />
                    </button>
                  </article>
                );
              })}
            </div>
            <form
              className="coupon-form"
              onSubmit={(e) => {
                e.preventDefault();
                const code = coupon.trim().toUpperCase();
                if (code === "LITTLE10") {
                  shopActions.coupon(code);
                  setCouponMessage(
                    "Preview coupon applied: 10% off, up to ₹500.",
                  );
                } else {
                  setCouponMessage(
                    "That preview code is not available. Try LITTLE10.",
                  );
                }
              }}
            >
              <label htmlFor="coupon">
                <Tag size={15} /> A little extra happiness
              </label>
              <div className="inline-field">
                <input
                  id="coupon"
                  placeholder="Enter a coupon code"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                />
                <button type="submit">Apply code</button>
                {state.coupon && (
                  <button
                    type="button"
                    onClick={() => {
                      shopActions.coupon("");
                      setCoupon("");
                      setCouponMessage("Coupon removed.");
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              <small>
                Try LITTLE10 in this local preview for 10% off (up to ₹500).
              </small>
              {couponMessage && (
                <p className="coupon-message" role="status">
                  {couponMessage}
                </p>
              )}
            </form>
            <div className="cart-confidence">
              <span>
                <LockKeyhole size={13} /> No payment collected
              </span>
              <span>
                <Heart size={13} /> Saved on this device
              </span>
            </div>
          </div>
          <OrderSummary />
        </div>
      ) : (
        <EmptyState
          title="A little empty, a lot of possibility"
          description="Your bag is waiting for its first little treasure. Find something that makes them smile."
        />
      )}
      {products.length > 0 && (
        <section className="section">
          <SectionHeading title="One more little smile?" href="/products" />
          <div className="product-grid home-product-grid">
            {products.slice(0, 5).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
export function WishlistPage() {
  const { products } = useCatalog();
  const state = useShop();
  const saved = products.filter((p) => state.wishlist.includes(p.id));
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs items={[{ label: "Your wishlist" }]} />
      <div className="cart-heading">
        <h1>
          Little things you love <span>({saved.length})</span>
        </h1>
        <Link className="text-link" href="/products">
          Keep discovering <ArrowRight size={15} />
        </Link>
      </div>
      {saved.length ? (
        <div className="product-grid wishlist-grid">
          {saved.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon="heart"
          title="Make a little wish"
          description="Tap the heart on something lovely. We’ll keep it here on this device for your next visit."
        />
      )}
    </main>
  );
}
