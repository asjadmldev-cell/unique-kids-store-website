"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";

import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Package,
  ChartNoAxesCombined,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
const subscribeReady = () => () => {};
export function AdminLogin() {
  const ready = useSyncExternalStore(subscribeReady, () => true, () => false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [show, setShow] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const r = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          password: data.get("password"),
          rememberMe: false,
        }),
      });
      if (!r.ok) {
        setError(
          r.status === 429
            ? "Too many attempts. Wait one minute and try again."
            : r.status === 503
              ? "Admin authentication is not configured yet."
              : "Email or password is incorrect. Please try again.",
        );
        return;
      }
      window.location.assign(new URL("/admin", window.location.origin).href);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main" className="admin-login">
      <section className="login-story">
        <Link href="/">
          <BrandLogo priority />
        </Link>
        <div>
          <span className="a-eyebrow">UNIQUE KIDS ZONE · STORE ADMIN</span>
          <h1>
            A little more joy.
            <br />A lot more possibility.
          </h1>
          <p>
            Everything you need to look after your store, your products, and
            your next little customer.
          </p>
          <div className="login-benefits">
            <span>
              <Package />
              Your catalogue, organised
            </span>
            <span>
              <ChartNoAxesCombined />
              Your business, at a glance
            </span>
            <span>
              <ShieldCheck />
              Access built around your team
            </span>
          </div>
        </div>
        <small>Little things. Big joy.</small>
      </section>
      <section className="login-form-wrap">
        <form method="post" onSubmit={submit} className="login-form">
          <div className="login-lock">
            <LockKeyhole />
          </div>
          <span className="a-eyebrow">WELCOME BACK</span>
          <h2>Sign in to your store</h2>
          <p>Use your administrator account to continue.</p>
          <label>
            Email address
            <input
              disabled={!ready}
              name="email"
              type="email"
              autoComplete="username"
              required
              placeholder="you@yourstore.com"
            />
          </label>
          <label>
            Password
            <div className="password-input">
              <input
                disabled={!ready}
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
              />
              <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {error && (
            <p className="a-error" role="alert">
              {error}
            </p>
          )}
          <button className="a-btn primary" disabled={!ready || busy}>
            {busy ? "Signing in…" : "Sign in securely"}
            <ArrowRight size={18} />
          </button>
          <div className="login-note">
            <ShieldCheck size={16} /> Authorised store staff only. Contact your
            store owner if you need access.
          </div>
          <Link className="back-store" href="/">
            ← Back to storefront
          </Link>
        </form>
      </section>
    </main>
  );
}
