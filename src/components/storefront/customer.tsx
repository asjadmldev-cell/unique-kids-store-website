"use client";
import { useCustomer } from "./customer-login";
import { CustomerProfileDetails } from "./customer-profile";
import { useCatalog } from "@/features/storefront/catalog-context";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  CreditCard,
  Heart,
  Info,
  MapPin,
  Package,
  ShoppingBag,
  Truck,
  UserRound,
} from "lucide-react";
import { formatPrice } from "@/features/storefront/catalog";
import {
  cartTotals,
  shopActions,
  useShop,
  type Address,
} from "@/features/storefront/store";
import { Breadcrumbs, EmptyState, ProductArt, useNotify } from "./common";
import { OrderSummary } from "./cart";

const blankAddress: Address = {
  name: "",
  email: "",
  phone: "",
  line1: "",
  city: "",
  state: "",
  pincode: "",
};
export function AddressForm({
  onSaved,
  buttonLabel = "Save on this device",
}: {
  onSaved?: () => void;
  buttonLabel?: string;
}) {
  const state = useShop();
  const [address, setAddress] = useState<Address>(
    state.address || blankAddress,
  );
  const [error, setError] = useState("");
  const notify = useNotify();
  const fields: {
    key: keyof Address;
    label: string;
    placeholder: string;
    type?: string;
    full?: boolean;
    autocomplete: string;
  }[] = [
    {
      key: "name",
      label: "Full name",
      placeholder: "Your name",
      autocomplete: "name",
    },
    {
      key: "phone",
      label: "Mobile number",
      placeholder: "10-digit mobile number",
      type: "tel",
      autocomplete: "tel-national",
    },
    {
      key: "email",
      label: "Email address",
      placeholder: "you@example.com",
      type: "email",
      full: true,
      autocomplete: "email",
    },
    {
      key: "line1",
      label: "Address",
      placeholder: "House / flat number, street & area",
      full: true,
      autocomplete: "street-address",
    },
    {
      key: "pincode",
      label: "PIN code",
      placeholder: "6-digit PIN code",
      autocomplete: "postal-code",
    },
    {
      key: "city",
      label: "Town / city",
      placeholder: "Your city",
      autocomplete: "address-level2",
    },
    {
      key: "state",
      label: "State",
      placeholder: "Your state",
      full: true,
      autocomplete: "address-level1",
    },
  ];
  return (
    <form
      className="address-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^[6-9]\d{9}$/.test(address.phone)) {
          setError("Enter a valid 10-digit Indian mobile number.");
          return;
        }
        if (!/^[1-9]\d{5}$/.test(address.pincode)) {
          setError("Enter a valid 6-digit Indian PIN code.");
          return;
        }
        if (Object.values(address).some((value) => !value.trim())) {
          setError("Please complete all address fields.");
          return;
        }
        shopActions.address(
          Object.fromEntries(
            Object.entries(address).map(([k, v]) => [k, v.trim()]),
          ) as Address,
        );
        setError("");
        notify("Your guest address is saved on this device");
        onSaved?.();
      }}
    >
      {fields.map((field) => (
        <label
          className={`form-field ${field.full ? "full" : ""}`}
          key={field.key}
        >
          {field.label}
          <input
            name={field.key}
            type={field.type || "text"}
            autoComplete={field.autocomplete}
            placeholder={field.placeholder}
            value={address[field.key]}
            onChange={(e) =>
              setAddress({ ...address, [field.key]: e.target.value })
            }
            maxLength={
              field.key === "phone" ? 10 : field.key === "pincode" ? 6 : 200
            }
            inputMode={
              field.key === "pincode" || field.key === "phone"
                ? "numeric"
                : undefined
            }
            required
          />
        </label>
      ))}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button className="primary-button" type="submit">
          {buttonLabel}
          <ArrowRight size={16} />
        </button>
        <p>Guest preview · Saved only in this browser</p>
      </div>
    </form>
  );
}
export function CheckoutPage() {
  const { products } = useCatalog();
  const state = useShop();
  const [step, setStep] = useState(0);
  const [editing, setEditing] = useState(false);
  const t = cartTotals(state, products);
  if (!state.cart.length)
    return (
      <main id="main" className="container page-content">
        <Breadcrumbs
          items={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]}
        />
        <EmptyState
          title="Your next little adventure starts in the shop"
          description="Add a little something to your bag before reviewing checkout."
        />
      </main>
    );
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs
        items={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]}
      />
      <div className="cart-heading">
        <h1>A few steps to a little joy</h1>
        <Link href="/cart" className="text-link">
          Back to your bag
        </Link>
      </div>
      <div className="checkout-steps">
        <span className={step === 0 ? "active" : ""}>
          <b>{step > 0 ? <Check size={12} /> : 1}</b> Delivery details
        </span>
        <i />
        <span className={step === 1 ? "active" : ""}>
          <b>2</b> Review
        </span>
        <i />
        <span>
          <b>3</b> Payment
        </span>
      </div>
      <div className="cart-layout">
        <div>
          <div className="checkout-notice">
            <Info size={18} />
            <div>
              <strong>You’re exploring the design preview</strong>
              <p>
                You can save an address and review your bag. Ordering and
                payments are not connected, so no purchase will be made.
              </p>
            </div>
          </div>
          {step === 0 ? (
            <section className="form-card">
              <h2>
                <MapPin
                  size={17}
                  style={{
                    display: "inline",
                    verticalAlign: "middle",
                    marginRight: 6,
                  }}
                />{" "}
                Where should the joy arrive?
              </h2>
              <p>
                Add a guest delivery address. This preview stores it only on
                this device.
              </p>
              {state.address && !editing ? (
                <>
                  <div className="saved-address">
                    <strong>{state.address.name}</strong>
                    <p>
                      {state.address.line1}
                      <br />
                      {state.address.city}, {state.address.state} –{" "}
                      {state.address.pincode}
                      <br />
                      {state.address.phone}
                    </p>
                    <button onClick={() => setEditing(true)}>Edit</button>
                  </div>
                  <button
                    className="primary-button"
                    style={{ marginTop: 18 }}
                    onClick={() => setStep(1)}
                  >
                    Review your bag <ArrowRight size={16} />
                  </button>
                </>
              ) : (
                <AddressForm
                  buttonLabel="Save & review your bag"
                  onSaved={() => {
                    setEditing(false);
                    setStep(1);
                  }}
                />
              )}
            </section>
          ) : (
            <>
              <section className="form-card">
                <h2>Delivering little happiness to</h2>
                {state.address && (
                  <div className="saved-address">
                    <strong>{state.address.name}</strong>
                    <p>
                      {state.address.line1}
                      <br />
                      {state.address.city}, {state.address.state} –{" "}
                      {state.address.pincode}
                      <br />
                      {state.address.phone}
                    </p>
                    <button
                      onClick={() => {
                        setStep(0);
                        setEditing(true);
                      }}
                    >
                      Edit address
                    </button>
                  </div>
                )}
              </section>
              <section className="form-card">
                <h2>Your little finds ({t.count})</h2>
                {state.cart.map((item) => {
                  const p = products.find((p) => p.id === item.id);
                  return p ? (
                    <div
                      className="review-item"
                      key={`${item.id}-${item.option}`}
                    >
                      <ProductArt
                        src={p.imageUrl}
                        index={p.image}
                        label={p.name}
                      />
                      <div>
                        <strong>{p.name}</strong>
                        <small>
                          {item.option} · Qty {item.quantity}
                        </small>
                      </div>
                      <span>{formatPrice(p.price * item.quantity)}</span>
                    </div>
                  ) : null;
                })}
                <p className="field-note">
                  Illustrative delivery:{" "}
                  {t.shipping ? formatPrice(t.shipping) : "free"} · Dates and
                  serviceability are not yet available.
                </p>
              </section>
              <section className="form-card">
                <h2>Payment</h2>
                <p>
                  Online payment and cash on delivery will be available after
                  the store’s payment and shipping services are connected.
                </p>
                <div className="payment-options">
                  <span>
                    <CreditCard size={20} /> UPI & cards
                    <small>Available at launch</small>
                  </span>
                  <span>
                    <Truck size={20} /> Cash on delivery
                    <small>Subject to serviceability</small>
                  </span>
                </div>
                <div className="checkout-notice">
                  <Info size={17} />
                  <div>
                    <strong>No payment is being collected</strong>
                    <p>
                      This is the end of the preview flow. Your bag and guest
                      address remain saved on this device.
                    </p>
                  </div>
                </div>
                <Link className="primary-button" href="/products">
                  Back to little discoveries <ArrowRight size={16} />
                </Link>
              </section>
            </>
          )}
        </div>
        <OrderSummary checkout />
      </div>
    </main>
  );
}
export function AccountPage({
  view = "profile",
}: {
  view?: "profile" | "addresses" | "orders";
}) {
  const { user, openLogin, logout } = useCustomer();
  const [signoutError, setSignoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const state = useShop();
  const notify = useNotify();
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs items={[{ label: "Your little corner" }]} />
      <div className="account-layout">
        <aside className="account-sidebar">
          <div className="account-greeting">
            <span className="account-avatar">
              <UserRound size={20} />
            </span>
            <div>
              <small>A little hello!</small>
              <strong>
                {user?.name || state.address?.name || "Lovely to see you"}
              </strong>
            </div>
          </div>
          {[
            {
              href: "/account",
              label: "My profile",
              Icon: UserRound,
              active: view === "profile",
            },
            {
              href: "/account/addresses",
              label: "My addresses",
              Icon: MapPin,
              active: view === "addresses",
            },
            {
              href: "/account/orders",
              label: "My orders",
              Icon: Package,
              active: view === "orders",
            },
            {
              href: "/wishlist",
              label: "My wishlist",
              Icon: Heart,
              active: false,
            },
          ].map(({ href, label, Icon, active }) => (
            <Link key={href} className={active ? "active" : ""} href={href}>
              <Icon size={17} />
              {label}
            </Link>
          ))}
        </aside>
        <section className="account-content">
          <h1>
            {view === "orders"
              ? "Your little orders"
              : view === "addresses"
                ? "A place for little deliveries"
                : "My Profile"}
          </h1>
          <p>
            {user
              ? "You’re signed in. Your shopping bag, wishlist and delivery drafts are saved on this device."
              : "Sign in with your mobile number to create your customer account."}
          </p>
          <div className="customer-account-summary">
            <div>
              <strong>
                {user ? user.name : "Welcome to your little corner"}
              </strong>
              <span>
                {user
                  ? `${user.phone} · Signed in locally`
                  : "Your favourites, your details, your little world."}
              </span>
            </div>
            {user ? (
              <button
                disabled={loggingOut}
                onClick={async () => {
                  setLoggingOut(true);
                  try {
                    await logout();
                    setSignoutError("");
                  } catch {
                    setSignoutError("Could not sign out. Please try again.");
                  } finally {
                    setLoggingOut(false);
                  }
                }}
              >
                {loggingOut ? "Signing out…" : "Sign out"}
              </button>
            ) : (
              <button className="primary-button" onClick={openLogin}>
                Login / Sign up
              </button>
            )}
          </div>
          {signoutError && <p role="alert">{signoutError}</p>}
          {view === "orders" ? (
            user?.orders.length ? (
              <div className="customer-account-orders">
                {user.orders.map((order) => (
                  <article key={order.id}>
                    <div>
                      <strong>#{order.number}</strong>
                      <small>
                        {new Date(order.placedAt).toLocaleDateString("en-IN")}
                      </small>
                    </div>
                    <span>{order.status.replaceAll("_", " ")}</span>
                    <strong>{formatPrice(Number(order.total))}</strong>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                title="Your story is just getting started"
                description="No orders have been placed. Real purchases and tracking updates will appear here after launch."
              />
            )
          ) : (
            <>
              {view === "profile" && (
                <div className="account-stat-cards">
                  <Link href="/wishlist">
                    <Heart size={20} />
                    <strong>{state.wishlist.length}</strong>Little favourites
                  </Link>
                  <Link href="/cart">
                    <ShoppingBag size={20} />
                    <strong>
                      {state.cart.reduce((n, item) => n + item.quantity, 0)}
                    </strong>
                    Items in your bag
                  </Link>
                  <Link href="/account/orders">
                    <Package size={20} />
                    <strong>{user?.orderCount ?? 0}</strong>Orders placed
                  </Link>
                </div>
              )}
              {view === "profile" && user && <CustomerProfileDetails user={user} />}
              {view === "addresses" && <div className="form-card">
                <h2>
                  {view === "addresses"
                    ? "Your guest delivery address"
                    : "A little about you"}
                </h2>
                <p>
                  Keep your details handy for this local preview. Avoid entering
                  sensitive information on a shared device.
                </p>
                <AddressForm key={state.address ? "saved" : "empty"} />
              </div>}
              {view === "addresses" && state.address && (
                <button
                  className="clear-profile"
                  onClick={() => {
                    shopActions.clearProfile();
                    notify("Saved guest details removed from this device");
                  }}
                >
                  Remove my saved details from this device
                </button>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
