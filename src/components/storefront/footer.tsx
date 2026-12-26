"use client";

import Link from "next/link";
import { ArrowRight, ArrowUp, ChevronRight, Headphones, Heart, Mail, MapPin, Phone, Send, ShoppingBag } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useCatalog } from "@/features/storefront/catalog-context";
import { storeContact, storeSocialLinks } from "@/features/storefront/store-contact";
import { SocialIcon } from "./social-icon";
import "./footer.css";

const quickLinks = [
  ["Home", "/"],
  ["All Products", "/products"],
  ["New Arrivals", "/products?sort=new"],
  ["My Account", "/account"],
  ["Track Your Order", "/track-order"],
  ["My Wishlist", "/wishlist"],
  ["About Us", "/about"],
  ["Contact Support", "/contact"],
];
const policyLinks = [
  ["Privacy & Website Terms", "/policies/privacy"],
  ["Returns & Cancellations", "/policies/returns"],
  ["Shipping Information", "/policies/shipping"],
  ["Help Centre & FAQs", "/help"],
];

export function StoreFooter() {
  const { categories, profile } = useCatalog();
  const shopLinks = categories.slice(0, 5).map(category => [category.name, `/products?category=${category.slug}`]);

  function backToTop() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector<HTMLAnchorElement>(".brand")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" });
  }

  return <footer id="store-footer" className="ukz-footer" aria-label="Store information">
    <div className="ukz-footer-inner">
      <div className="ukz-footer-main">
        <div className="ukz-footer-brand">
          <Link className="ukz-footer-logo" href="/" aria-label="Unique Kids Zone home"><BrandLogo /></Link>
          <div className="ukz-footer-brand-copy">
            <p className="ukz-footer-tagline">A little world of happy discoveries.</p>
            <p>Toys, baby essentials, kids fashion and everyday favourites — all in one place.</p>
            <span className="ukz-footer-signoff"><Heart size={17} aria-hidden="true" /> Little things. Big joy.</span>
          </div>
          <div className="ukz-footer-brand-actions">
            <Link href="/products"><ShoppingBag size={21} aria-hidden="true" /><span>Explore<br />our collection</span></Link>
            <Link href="/help"><Headphones size={22} aria-hidden="true" /><span>Friendly<br />customer support</span></Link>
          </div>
        </div>
        {[{ id: "shop", title: "Shop by Categories", links: shopLinks }, { id: "quick", title: "Quick Links", links: quickLinks }, { id: "policies", title: "Policies & Help", links: policyLinks }].map(group => <nav className="ukz-footer-links" key={group.id} aria-labelledby={`footer-${group.id}-heading`}>
          <h3 id={`footer-${group.id}-heading`}>{group.title}</h3>
          <ul>{group.links.map(([label, href]) => <li key={href}><Link href={href}><span>{label}</span><ChevronRight size={15} aria-hidden="true" /></Link></li>)}</ul>
          {group.id === "shop" && <Link className="ukz-footer-all" href="/categories">View all categories <ArrowRight size={16} aria-hidden="true" /></Link>}
        </nav>)}
        <section className="ukz-footer-contact" aria-labelledby="footer-contact-heading">
          <h3 id="footer-contact-heading">Contact Us</h3>
          <address>
            <div className="ukz-footer-address"><MapPin size={23} aria-hidden="true" /><div><strong>{storeContact.name}</strong><p>{storeContact.address}</p></div></div>
            <a href={storeContact.phoneHref}><Phone size={22} aria-hidden="true" /><span><small>Mobile / WhatsApp</small>{storeContact.phone}</span></a>
            {profile?.supportEmail && <a href={`mailto:${profile.supportEmail}`}><Mail size={22} aria-hidden="true" /><span>{profile.supportEmail}</span></a>}
          </address>
          <a className="ukz-footer-whatsapp" href={storeContact.whatsappHref} target="_blank" rel="noopener noreferrer"><SocialIcon name="WhatsApp" /> Chat on WhatsApp <ArrowRight size={16} aria-hidden="true" /></a>
        </section>
      </div>
      <div className="ukz-footer-discover">
        <Send size={34} aria-hidden="true" />
        <div><h2>Discover a little more joy</h2><p>Explore new arrivals, playful favourites and little essentials for every age.</p></div>
        <Link href="/products" className="ukz-footer-explore">Explore Products <ArrowRight size={19} aria-hidden="true" /></Link>
        <div className="ukz-footer-connect"><span>Social platforms</span><div className="ukz-footer-socials">
          {storeSocialLinks.map(social => <a key={social.name} className={`ukz-footer-social ukz-social-${social.name.toLowerCase()}`} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.name === "WhatsApp" ? "Chat with Unique Kids Zone on WhatsApp (opens in a new tab)" : `Open ${social.name} (opens in a new tab)`} title={social.name}><SocialIcon name={social.name} /></a>)}
        </div></div>
      </div>
      <div className="ukz-footer-bottom">
        <p>© {new Date().getFullYear()} {storeContact.name}. All rights reserved.</p>
        <div className="ukz-footer-bottom-links"><Link href="/policies/privacy">Privacy & Terms</Link><Link href="/contact">Contact Us</Link></div>
        <button type="button" className="ukz-footer-top-button" onClick={backToTop}>Back to top <ArrowUp size={16} aria-hidden="true" /></button>
      </div>
    </div>
  </footer>;
}
