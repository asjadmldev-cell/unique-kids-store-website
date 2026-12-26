"use client";
import { useCatalog } from "@/features/storefront/catalog-context";
import { useCustomer } from "./customer-login";
import { HeaderTools, headerCopy, useNavigationLanguage } from "./header-tools";
import { StoreFooter } from "./footer";
import { CategoryNavigation } from "./category-navigation";
import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  HelpCircle,
  Home,
  LayoutGrid,
  MapPin,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { cartTotals, useShop } from "@/features/storefront/store";
import { FeedbackProvider, ProductArt } from "./common";

function Header() {
  const { user, openLogin } = useCustomer();
  const { language } = useNavigationLanguage();
  const copy = headerCopy[language];
  const { products, categories } = useCatalog();
  const state = useShop();
  const { count } = cartTotals(state, products);
  const path = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinValue, setPinValue] = useState("");
  const [pinError, setPinError] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);
  const pinDialog = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!searchRef.current?.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const suggestions = products
    .filter((p) =>
      `${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase()),
    )
    .slice(0, 4);
  return (
    <>
      <header className="site-header commerce-header">
        <div className="container commerce-header-inner">
          <div className="commerce-brand-row">
            <button
              className="mobile-menu icon-button"
              aria-label="Open menu"
              onClick={() => drawer.current?.showModal()}
            >
              <Menu />
            </button>
            <Link href="/" className="brand" aria-label="Unique Kids Zone home">
              <BrandLogo priority />
            </Link>
            <div className="commerce-brand-caption">
              <strong>{copy.tagline}</strong>
              <span>{copy.caption}</span>
            </div>
            <button
              className="commerce-location"
              onClick={() => pinDialog.current?.showModal()}
            >
              <MapPin size={24} />
              <span>{pin || copy.location}</span>
              <ChevronDown size={17} />
            </button>
          </div>
          <div className="commerce-toolbar">
            <form
              className="search-box"
              ref={searchRef}
              role="search"
              action="/products"
              onSubmit={(e) => {
                e.preventDefault();
                setSearchOpen(false);
                router.push(`/products?q=${encodeURIComponent(query)}`);
              }}
            >
              <Search size={19} />
              <input
                name="q"
                aria-label="Search products"
                placeholder={copy.search}
                autoComplete="off"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSearchOpen(false);
                }}
              />
              <button aria-label="Submit search" type="submit">
                <ArrowRight size={18} />
              </button>
              {searchOpen && query.length > 0 && (
                <div className="search-suggestions">
                  <div className="suggestion-caption">
                    {suggestions.length
                      ? "A few lovely finds"
                      : "No exact matches yet"}
                  </div>
                  {suggestions.map((p) => (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      onClick={() => {
                        setSearchOpen(false);
                        setQuery("");
                      }}
                    >
                      <ProductArt
                        src={p.imageUrl}
                        index={p.image}
                        label={p.name}
                      />
                      <span>
                        {p.name}
                        <small>{p.brand}</small>
                      </span>
                      <ChevronRight size={15} />
                    </Link>
                  ))}
                  <button type="submit" className="all-results">
                    See results for “{query}” <ArrowRight size={15} />
                  </button>
                </div>
              )}
            </form>
            <HeaderTools
              count={count}
              wishlistCount={state.wishlist.length}
              user={user}
              openLogin={openLogin}
            />
          </div>
        </div>
      </header>
      <CategoryNavigation />
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {[
          { href: "/", label: copy.home, Icon: Home },
          { href: "/categories", label: copy.categories, Icon: LayoutGrid },
          { href: "/wishlist", label: copy.wishlist, Icon: Heart },
          { href: "/cart", label: copy.cart, Icon: ShoppingBag },
          { href: "/account", label: copy.account, Icon: UserRound },
        ].map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className={path === href ? "active" : ""}
          >
            <span className="counter-icon">
              <Icon size={21} />
              {href === "/cart" && count > 0 && <b>{count}</b>}
            </span>
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <dialog
        ref={drawer}
        className="mobile-drawer"
        onClick={(e) => {
          if (e.target === e.currentTarget) drawer.current?.close();
        }}
      >
        <div className="drawer-top">
          <strong>Explore little joys</strong>
          <button
            className="icon-button"
            aria-label="Close menu"
            onClick={() => drawer.current?.close()}
          >
            <X />
          </button>
        </div>
        <Link
          href="/"
          onClick={() => drawer.current?.close()}
          className="drawer-home"
        >
          <Home size={18} /> Home
        </Link>
        <p className="eyebrow">SHOP BY CATEGORY</p>
        {categories.map((c) => (
          <Link
            className="drawer-link"
            key={c.slug}
            href={`/products?category=${c.slug}`}
            onClick={() => drawer.current?.close()}
          >
            <ProductArt src={c.imageUrl} index={c.image} label={c.name} />
            {c.name}
            <ChevronRight size={16} />
          </Link>
        ))}
        <Link
          className="drawer-help"
          href="/help"
          onClick={() => drawer.current?.close()}
        >
          <HelpCircle size={18} /> Help & FAQs
        </Link>
      </dialog>
      <dialog
        ref={pinDialog}
        className="location-dialog"
        aria-label="Delivery location"
      >
        <div className="dialog-heading">
          <h2>A little closer to you</h2>
          <button
            className="icon-button"
            aria-label="Close location selector"
            onClick={() => pinDialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>Choose your delivery PIN code for this browsing session.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^[1-9]\d{5}$/.test(pinValue)) {
              setPinError("Please enter a valid 6-digit Indian PIN code.");
              return;
            }
            setPin(pinValue);
            setPinError("");
            pinDialog.current?.close();
          }}
        >
          <label htmlFor="location-pin">Delivery PIN code</label>
          <div className="inline-field">
            <input
              id="location-pin"
              inputMode="numeric"
              maxLength={6}
              value={pinValue}
              onChange={(e) => setPinValue(e.target.value)}
              placeholder="Enter 6-digit PIN"
            />
            <button className="primary-button" type="submit">
              Save <Check size={16} />
            </button>
          </div>
          {pinError && (
            <p role="alert" className="field-error">
              {pinError}
            </p>
          )}
        </form>
        <small>
          Serviceability and delivery dates will be available when the store
          opens.
        </small>
      </dialog>
    </>
  );
}
export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (
    <FeedbackProvider>
      <Header />
      {children}
      <StoreFooter />
    </FeedbackProvider>
  );
}
