"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCustomer } from "./customer-login";
import { useNotify } from "./common";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  BellRing,
  Bookmark,
  Check,
  ChevronDown,
  Globe2,
  LogOut,
  ShoppingCart,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import type { CustomerSession } from "@/features/storefront/customer-types";
import "./header-tools.css";

const languageKey = "ukz-navigation-language";
function readLanguage(): "en" | "hi" {
  try {
    return localStorage.getItem(languageKey) === "hi" ? "hi" : "en";
  } catch {
    return "en";
  }
}
function subscribeLanguage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("ukz-language", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("ukz-language", callback);
  };
}
export function useNavigationLanguage() {
  const language = useSyncExternalStore<"en" | "hi">(
    subscribeLanguage,
    readLanguage,
    () => "en",
  );
  function setLanguage(value: "en" | "hi") {
    try {
      localStorage.setItem(languageKey, value);
    } catch {}
    window.dispatchEvent(new Event("ukz-language"));
  }
  return { language, setLanguage };
}
export const headerCopy = {
  en: {
    location: "Select location",
    search: "Search for products, brands and more",
    categories: "All categories",
    offers: "Offers",
    arrivals: "New arrivals",
    home: "Home",
    wishlist: "Wishlist",
    cart: "Cart",
    account: "Account",
    vendor: "Vendor Login",
    tracking: "Track Your Order",
    login: "Login",
    tagline: "A little world of happy discoveries",
    caption: "Baby · Kids · Toys · Fashion & More",
    nav: [
      "Baby essentials",
      "Toys & games",
      "Ride-on toys",
      "Learning & education",
      "Kids fashion",
    ],
  },
  hi: {
    location: "लोकेशन चुनें",
    search: "प्रोडक्ट, ब्रांड और बहुत कुछ खोजें",
    categories: "सभी कैटेगरी",
    offers: "ऑफ़र",
    arrivals: "नए प्रोडक्ट",
    home: "होम",
    wishlist: "पसंदीदा",
    cart: "कार्ट",
    account: "मेरा अकाउंट",
    vendor: "विक्रेता लॉगिन",
    tracking: "ऑर्डर ट्रैक करें",
    login: "लॉगिन",
    tagline: "खुशियों और नई खोजों की छोटी-सी दुनिया",
    caption: "बेबी · बच्चे · खिलौने · फ़ैशन और भी बहुत कुछ",
    nav: [
      "बेबी केयर",
      "खिलौने और खेल",
      "राइड-ऑन खिलौने",
      "खेलते हुए सीखें",
      "बच्चों का फ़ैशन",
    ],
  },
};

export function HeaderTools({
  count,
  wishlistCount,
  user,
  openLogin,
}: {
  count: number;
  wishlistCount: number;
  user: CustomerSession | null;
  openLogin: () => void;
}) {
  const { language, setLanguage } = useNavigationLanguage();
  const copy = headerCopy[language];
  const { logout } = useCustomer();
  const router = useRouter();
  const notify = useNotify();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [open, setOpen] = useState<"language" | "currency" | "updates" | "profile" | null>(
    null,
  );
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && open) {
        root.current
          ?.querySelector<HTMLButtonElement>(`[data-popover="${open}"]`)
          ?.focus();
        setOpen(null);
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  function toggle(menu: NonNullable<typeof open>) {
    setLogoutError("");
    setOpen((value) => (value === menu ? null : menu));
  }
  async function signOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logout();
      setOpen(null);
      router.replace("/");
      notify(language === "en" ? "Logged out successfully" : "आप लॉगआउट हो गए हैं");
    } catch {
      setLogoutError(language === "en" ? "Could not log out. Please try again." : "लॉगआउट नहीं हुआ। फिर से कोशिश करें।");
    } finally {
      setLoggingOut(false);
    }
  }
  return (
    <div className="commerce-tools" ref={root}>
      <div className="commerce-preferences">
        <div className="commerce-control">
          <button
            type="button"
            className="commerce-preference"
            aria-label="Choose navigation language"
            aria-expanded={open === "language"}
            aria-controls="header-language-menu"
            data-popover="language"
            onClick={() => toggle("language")}
          >
            <Globe2 size={19} />
            <span>{language === "en" ? "English" : "हिन्दी"}</span>
            <ChevronDown size={13} />
          </button>
          {open === "language" && (
            <div
              className="commerce-popover"
              id="header-language-menu"
              aria-label="Navigation language"
            >
              <strong>
                {language === "en" ? "Navigation language" : "मेन्यू की भाषा"}
              </strong>
              <p>
                {language === "en"
                  ? "Choose the language for store menus. Product details remain in English."
                  : "स्टोर मेन्यू की भाषा चुनें। प्रोडक्ट की जानकारी अंग्रेज़ी में रहेगी।"}
              </p>
              {(
                [
                  ["en", "English"],
                  ["hi", "हिन्दी"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  className="commerce-option"
                  aria-pressed={language === value}
                  onClick={() => {
                    setLanguage(value);
                    setOpen(null);
                  }}
                >
                  <span>{label}</span>
                  {language === value && <Check size={16} />}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="commerce-control">
          <button
            type="button"
            className="commerce-preference commerce-currency"
            aria-label="Choose currency"
            aria-expanded={open === "currency"}
            aria-controls="header-currency-menu"
            data-popover="currency"
            onClick={() => toggle("currency")}
          >
            <span aria-hidden="true">₹</span>
            <span>INR</span>
            <ChevronDown size={13} />
          </button>
          {open === "currency" && (
            <div
              className="commerce-popover"
              id="header-currency-menu"
              aria-label="Store currency"
            >
              <strong>
                {language === "en" ? "Store currency" : "स्टोर की मुद्रा"}
              </strong>
              <p>
                {language === "en"
                  ? "All prices are shown in Indian rupees."
                  : "सभी कीमतें भारतीय रुपये में दिखाई जाती हैं।"}
              </p>
              <button
                className="commerce-option"
                aria-pressed="true"
                onClick={() => setOpen(null)}
              >
                <span>₹ INR · Indian Rupee</span>
                <Check size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="commerce-quick-actions">
        <Link
          href="/cart"
          className="commerce-colour-icon commerce-cart"
          aria-label={`${copy.cart}${count ? ` (${count})` : ""}`}
          title={copy.cart}
        >
          <ShoppingCart size={33} strokeWidth={1.7} />
          {count > 0 && <b>{count > 99 ? "99+" : count}</b>}
        </Link>
        <Link
          href="/wishlist"
          className="commerce-colour-icon commerce-bookmark"
          aria-label={`${copy.wishlist}${wishlistCount ? ` (${wishlistCount})` : ""}`}
          title={copy.wishlist}
        >
          <Bookmark size={31} fill="currentColor" strokeWidth={1.5} />
          {wishlistCount > 0 && (
            <b>{wishlistCount > 99 ? "99+" : wishlistCount}</b>
          )}
        </Link>
        <div className="commerce-control commerce-updates-control">
          <button
            type="button"
            className="commerce-colour-icon commerce-bell"
            aria-label="Store notifications"
            title={language === "en" ? "Store updates" : "स्टोर अपडेट"}
            aria-expanded={open === "updates"}
            aria-controls="header-updates-menu"
            data-popover="updates"
            onClick={() => toggle("updates")}
          >
            <BellRing size={32} fill="#ffd44b" strokeWidth={1.5} />
          </button>
          {open === "updates" && (
            <div
              className="commerce-popover commerce-updates"
              id="header-updates-menu"
              aria-label="Store updates"
            >
              <div className="commerce-popover-title">
                <strong>
                  {language === "en" ? "Store updates" : "स्टोर अपडेट"}
                </strong>
                <button
                  aria-label="Close store updates"
                  onClick={() => setOpen(null)}
                >
                  <X size={16} />
                </button>
              </div>
              <Link
                href="/products?sort=new"
                className="commerce-update-item"
                onClick={() => setOpen(null)}
              >
                <span>
                  <Sparkles size={19} />
                </span>
                <div>
                  <b>
                    {language === "en"
                      ? "A new year of little joys"
                      : "नए साल की नई खुशियाँ"}
                  </b>
                  <p>
                    {language === "en"
                      ? "Explore the New Year collection and our newest finds."
                      : "नए साल का कलेक्शन और नए प्रोडक्ट देखें।"}
                  </p>
                </div>
              </Link>
              <Link
                href="/account/orders"
                className="commerce-update-footer"
                onClick={() => setOpen(null)}
              >
                {language === "en" ? "View my orders" : "मेरे ऑर्डर देखें"} →
              </Link>
            </div>
          )}
        </div>
      </div>
      <div className="commerce-account-actions">
        <Link
          href="/admin/login"
          className="commerce-dark-button commerce-vendor"
          title="Store administrator sign-in"
        >
          {copy.vendor}
        </Link>
        <Link
          href="/track-order"
          className="commerce-dark-button commerce-track"
        >
          {copy.tracking}
        </Link>
        {user ? (
          <div className="commerce-profile-control" onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(value => value === "profile" ? null : value);
          }}>
            <button
              type="button"
              className="commerce-dark-button commerce-profile-trigger"
              aria-label="Profile menu"
              aria-expanded={open === "profile"}
              aria-controls="header-profile-menu"
              data-popover="profile"
              title={user.name}
              onClick={() => toggle("profile")}
            >
              <UserRound size={17} /><span>{user.name.split(" ")[0]}</span><ChevronDown size={13} />
            </button>
            {open === "profile" && <div className="commerce-profile-menu" id="header-profile-menu" aria-label="Your account">
              <div className="commerce-profile-identity"><strong>{user.name}</strong><span>{user.email || user.phone}</span></div>
              <Link href="/account" onClick={() => setOpen(null)}><UserRound size={21} /><span>{language === "en" ? "Profile" : "प्रोफ़ाइल"}</span></Link>
              <button className="commerce-profile-logout" aria-disabled={loggingOut} aria-busy={loggingOut} onClick={signOut}><LogOut size={21} /><span>{loggingOut ? (language === "en" ? "Logging out…" : "लॉगआउट हो रहा है…") : (language === "en" ? "Logout" : "लॉगआउट")}</span></button>
              {logoutError && <p role="alert">{logoutError}</p>}
            </div>}
          </div>
        ) : (
          <button
            type="button"
            className="commerce-dark-button commerce-login"
            aria-label="Login / Signup"
            onClick={() => {
              setOpen(null);
              openLogin();
            }}
          >
            {copy.login}
          </button>
        )}
      </div>
    </div>
  );
}
