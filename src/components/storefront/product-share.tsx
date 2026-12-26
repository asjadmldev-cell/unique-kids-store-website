"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, X } from "lucide-react";
import type { Product } from "@/features/storefront/catalog";
import styles from "./product-share.module.css";
import { SocialIcon, type SocialName } from "./social-icon";

type ShareItem = { name: string; url: string };
const ShareContext = createContext<(product: Pick<Product, "name" | "slug">) => void>(() => {});
export const useProductShare = () => useContext(ShareContext);


export function ProductShareProvider({ children }: { children: React.ReactNode }) {
  const [item, setItem] = useState<ShareItem | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [instagram, setInstagram] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!item || !dialog.current) return;
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
    };
  }, [item]);

  function open(product: Pick<Product, "name" | "slug">) {
    opener.current = document.activeElement as HTMLElement;
    setCopied(false);
    setFeedback("");
    setInstagram(false);
    setItem({ name: product.name, url: new URL(`/products/${product.slug}`, window.location.origin).href });
  }

  async function copyLink(forInstagram = false) {
    if (!item) return;
    setInstagram(forInstagram);
    try {
      await navigator.clipboard.writeText(item.url);
      setCopied(true);
      setFeedback(forInstagram ? "Link copied. Open Instagram and paste it into your message or story." : "Product link copied!");
    } catch {
      setCopied(false);
      input.current?.focus();
      input.current?.select();
      setFeedback("Select and copy the link above to share it.");
    }
  }

  const encodedUrl = encodeURIComponent(item?.url ?? "");
  const text = encodeURIComponent(item?.name ?? "");
  const links: { name: SocialName; href: string }[] = [
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { name: "X", href: `https://x.com/intent/tweet?url=${encodedUrl}&text=${text}` },
    { name: "WhatsApp", href: `https://wa.me/?text=${text}%20${encodedUrl}` },
    { name: "Telegram", href: `https://t.me/share/url?url=${encodedUrl}&text=${text}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
  ];

  return <ShareContext.Provider value={open}>
    {children}
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="product-share-title" aria-describedby="product-share-description" onClose={() => setItem(null)} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      {item && <div className={styles.content}>
        <button className={styles.close} aria-label="Close share dialog" autoFocus onClick={() => dialog.current?.close()}><X size={24} /></button>
        <div className={styles.intro}>
          <span className={styles.linkIcon}><Link2 size={27} /></span>
          <h2 id="product-share-title">Share with Friends</h2>
          <p id="product-share-description">Found something you love? Share it with your friends.</p>
        </div>
        <label className={styles.label} htmlFor="product-share-url">Share your link</label>
        <div className={styles.linkField}>
          <input ref={input} id="product-share-url" value={item.url} readOnly onFocus={event => event.currentTarget.select()} aria-label="Product link" />
          <button onClick={() => copyLink()}>{copied ? <Check size={20} /> : <Copy size={20} />}{copied ? "Copied!" : "Copy link"}</button>
        </div>
        <div className={styles.socialHeading}>Share to</div>
        <div className={styles.socials}>
          {links.map(link => <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${link.name}`} className={styles.social}>
            <span className={`${styles.circle} ${styles[link.name.toLowerCase()]}`}><SocialIcon name={link.name} /></span><span>{link.name}</span>
          </a>)}
          <button className={styles.social} aria-label="Share on Instagram" onClick={() => copyLink(true)}>
            <span className={`${styles.circle} ${styles.instagram}`}><SocialIcon name="Instagram" /></span><span>Instagram</span>
          </button>
        </div>
        <p className={styles.feedback} role="status">{feedback}{instagram && <> <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Open Instagram <span aria-hidden="true">↗</span></a></>}</p>
      </div>}
    </dialog>
  </ShareContext.Provider>;
}
