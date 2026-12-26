"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Heart,
  LockKeyhole,
  Phone,
  ShieldCheck,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import type { CustomerSession } from "@/features/storefront/customer-types";
import { shopActions } from "@/features/storefront/store";
import "./customer-login.css";

async function authenticationRequest(url: string, body: Record<string, string>) {
  try {
    return await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    if (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name)) {
      throw new Error("The connection is taking too long. Please try again.");
    }
    throw error;
  }
}

const CustomerContext = createContext<{
  user: CustomerSession | null;
  openLogin: () => void;
  logout: () => Promise<void>;
  signedIn: (user: CustomerSession) => void;
  localOtp: boolean;
}>({
  user: null,
  openLogin: () => {},
  logout: async () => {},
  signedIn: () => {},
  localOtp: false,
});
export const useCustomer = () => useContext(CustomerContext);
export function CustomerProvider({
  initialUser,
  localOtp,
  children,
}: {
  initialUser: CustomerSession | null;
  localOtp: boolean;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState(initialUser),
    [open, setOpen] = useState(false),
    [version, setVersion] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (open) {
      dialog.current?.showModal();
      const previous = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previous;
      };
    }
    dialog.current?.close();
  }, [open]);
  async function logout() {
    const response = await authenticationRequest("/api/auth/sign-out", {});
    if (!response.ok) throw Error("Could not sign out. Please try again.");
    setUser(null);
    shopActions.clearProfile();
    router.refresh();
  }
  return (
    <CustomerContext.Provider
      value={{
        user,
        openLogin: () => {
          setVersion((v) => v + 1);
          setOpen(true);
        },
        logout,
        signedIn: setUser,
        localOtp,
      }}
    >
      {children}
      <dialog
        className="customer-login-dialog"
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        aria-label="Customer login"
      >
        {open && <CustomerLogin key={version} onClose={() => setOpen(false)} />}
      </dialog>
    </CustomerContext.Provider>
  );
}
const subscribeReady = () => () => {};
export function CustomerLogin({ onClose }: { onClose?: () => void }) {
  const { user, localOtp, signedIn } = useCustomer();
  const router = useRouter();
  const ready = useSyncExternalStore(
    subscribeReady,
    () => true,
    () => false,
  );
  const [step, setStep] = useState<"details" | "otp" | "success">("details"),
    [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [otp, setOtp] = useState(""),
    [localCode, setLocalCode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [resendIn, setResendIn] = useState(0);
  const otpInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(
      () => setResendIn((t) => Math.max(0, t - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [resendIn]);
  useEffect(() => {
    if (step === "otp") otpInput.current?.focus();
  }, [step]);
  async function send() {
    setBusy(true);
    setError("");
    try {
      const response = await authenticationRequest("/api/customer/otp", { action: "send", name, phone });
      const result = await response.json();
      if (!response.ok) {
        if (result.retryAfter) setResendIn(result.retryAfter);
        throw Error(result.error);
      }
      setLocalCode(result.localCode ?? "");
      setOtp(result.localCode ?? "");
      setResendIn(result.resendAfter);
      setStep("otp");
    } catch (e) {
      setError(
        (e as Error).message || "Could not request OTP. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await authenticationRequest("/api/customer/otp", { action: "verify", name, phone, code: otp });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      signedIn(result.user);
      setLocalCode("");
      setOtp("");
      setStep("success");
      router.refresh();
    } catch (e) {
      setError((e as Error).message || "Unable to verify OTP.");
    } finally {
      setBusy(false);
    }
  }
  function continueShopping() {
    if (onClose) onClose();
    else router.replace("/account");
  }
  return (
    <div className="customer-login-card">
      <aside className="customer-login-story">
        <Link href="/" onClick={onClose}>
          <BrandLogo />
        </Link>
        <span className="customer-login-kicker">YOUR LITTLE WORLD OF JOY</span>
        <h2>
          A little hello.
          <br />
          <span>A lot to love.</span>
        </h2>
        <p>All your favourite finds, saved in one happy place.</p>
        <ul>
          <li>
            <ShoppingBag size={17} />
            Your orders, in one place
          </li>
          <li>
            <Heart size={17} />
            Keep your little favourites
          </li>
          <li>
            <ShieldCheck size={17} />A simple, password-free login
          </li>
        </ul>
        <div className="customer-login-art" aria-hidden="true" />
        <small>Little things. Big joy.</small>
      </aside>
      <section className="customer-login-form-area">
        {onClose && (
          <button
            type="button"
            className="customer-login-close"
            aria-label="Close login"
            onClick={onClose}
          >
            <X size={21} />
          </button>
        )}
        {step === "success" ? (
          <div className="customer-login-success" role="status">
            <span>
              <CheckCircle2 size={42} />
            </span>
            <span className="customer-login-kicker">YOU’RE ALL SET</span>
            <h1>Login successful!</h1>
            <p>
              Welcome, <strong>{user?.name ?? name}</strong>.<br />
              Your next little discovery is waiting.
            </p>
            <div className="customer-login-verified">
              <Check size={16} /> {user?.phone ?? `+91 ${phone}`} · Logged in
              locally
            </div>
            <button
              className="customer-login-submit"
              onClick={continueShopping}
            >
              Continue shopping <ArrowRight size={18} />
            </button>
            <Link href="/account" onClick={onClose}>
              Go to my account
            </Link>
          </div>
        ) : (
          <>
            {step === "otp" && (
              <button
                type="button"
                className="customer-login-back"
                onClick={() => {
                  setStep("details");
                  setError("");
                }}
              >
                <ArrowLeft size={16} />
                Change details
              </button>
            )}
            <div className="customer-login-form-icon">
              {step === "details" ? (
                <UserRound size={24} />
              ) : (
                <LockKeyhole size={24} />
              )}
            </div>
            <span className="customer-login-kicker">
              {step === "details"
                ? "WELCOME TO UNIQUE KIDS ZONE"
                : "ONE LITTLE STEP TO GO"}
            </span>
            <h1>
              {step === "details"
                ? "Let’s get you signed in"
                : "Verify your number"}
            </h1>
            <p className="customer-login-intro">
              {step === "details" ? (
                "Enter your mobile number and name to get started."
              ) : (
                <>
                  Enter the six-digit OTP for <strong>+91 {phone}</strong>.
                </>
              )}
            </p>
            {step === "details" ? (
              <form
                method="post"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                <label htmlFor="customer-mobile">Mobile number</label>
                <div className="customer-phone-field">
                  <span>+91</span>
                  <input
                    id="customer-mobile"
                    name="phone"
                    disabled={!ready || busy}
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    pattern="[6-9][0-9]{9}"
                    required
                    placeholder="Enter 10-digit mobile number"
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                  />
                  <Phone size={17} aria-hidden="true" />
                </div>
                <label htmlFor="customer-name">Your full name</label>
                <input
                  id="customer-name"
                  name="name"
                  disabled={!ready || busy}
                  autoComplete="name"
                  minLength={2}
                  maxLength={80}
                  required
                  placeholder="What should we call you?"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {error && (
                  <p className="customer-login-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  className="customer-login-submit"
                  disabled={
                    !ready ||
                    busy ||
                    !localOtp ||
                    !/^[6-9]\d{9}$/.test(phone) ||
                    name.trim().length < 2
                  }
                >
                  {busy ? "Getting your OTP…" : "Get OTP"}
                  <ArrowRight size={18} />
                </button>
                <p className="customer-login-privacy">
                  Read our{" "}
                  <Link href="/policies/privacy" onClick={onClose}>
                    privacy policy
                  </Link>{" "}
                  to learn how your details are used.
                </p>
              </form>
            ) : (
              <form method="post" onSubmit={verify}>
                <label htmlFor="customer-otp">Enter OTP</label>
                <input
                  ref={otpInput}
                  className="customer-otp-input"
                  id="customer-otp"
                  name="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  minLength={6}
                  pattern="[0-9]{6}"
                  required
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
                {localCode && (
                  <div className="customer-local-otp">
                    <span>
                      <strong>Local test OTP</strong>
                      <small>Generated here automatically · No SMS sent</small>
                    </span>
                    <b data-testid="local-otp">{localCode}</b>
                  </div>
                )}
                {error && (
                  <p className="customer-login-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  className="customer-login-submit"
                  disabled={busy || otp.length !== 6}
                >
                  {busy ? "Verifying…" : "Verify & login"}
                  <ArrowRight size={18} />
                </button>
                <div className="customer-otp-resend">
                  <span>Didn’t get the code?</span>
                  <button
                    type="button"
                    disabled={busy || resendIn > 0}
                    onClick={send}
                  >
                    {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend OTP"}
                  </button>
                </div>
                <p className="customer-login-privacy">
                  OTPs expire after 5 minutes. Never share a real OTP with
                  anyone.
                </p>
              </form>
            )}
            <div className="customer-login-local-note">
              <ShieldCheck size={16} />
              <p>
                {localOtp
                  ? "Local preview: OTP appears on this screen. No text message is sent to your phone."
                  : "Mobile sign-in will be available after the SMS service is connected."}
              </p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
export function CustomerLoginPage() {
  const { user } = useCustomer();
  const [wasSignedIn] = useState(Boolean(user));
  return (
    <main id="main" className="customer-login-page">
      {wasSignedIn && user ? (
        <div className="customer-already-signed">
          <CheckCircle2 size={35} />
          <h1>You’re signed in, {user.name}</h1>
          <Link className="primary-button" href="/account">
            Go to my account <ArrowRight size={17} />
          </Link>
        </div>
      ) : (
        <CustomerLogin />
      )}
    </main>
  );
}
