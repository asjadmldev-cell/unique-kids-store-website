"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  HelpCircle,
  Lightbulb,
  Mail,
  Phone,
  MessageCircle,
  MapPin,
  Package,
  Sparkles,
  Truck,
} from "lucide-react";
import { Breadcrumbs } from "./common";
import { storeContact } from "@/features/storefront/store-contact";

const faqs = [
  [
    "Can I place an order right now?",
    "You’re exploring the local design preview. You can browse sample products, add them to your bag, save a wishlist and review checkout. Orders and payments are not enabled yet.",
  ],
  [
    "Are the products and prices final?",
    "The products, images, prices and ratings currently shown are design samples. The verified catalogue, product specifications, stock and final prices will be published before the store opens.",
  ],
  [
    "Where are my cart and wishlist saved?",
    "Your selections are saved in this browser on this device. They are not yet connected to a customer account, so they will not follow you to another browser or device.",
  ],
  [
    "How do I check delivery to my PIN code?",
    "You can enter a six-digit Indian PIN code in the header or on a product page. The preview validates the format only. Actual serviceability, courier charges and delivery dates will be confirmed after shipping is connected.",
  ],
  [
    "Can I try a coupon?",
    "Yes. Use LITTLE10 in the preview cart to see a 10% illustrative discount, capped at ₹500. This is a local design example, not a published promotion.",
  ],
  [
    "How will returns and cancellations work?",
    "The store’s approved return, cancellation and refund terms will be published before orders open. No paid orders exist in this preview, and no return or refund request is being processed.",
  ],
  [
    "How do I remove my saved guest details?",
    "Go to My account and choose “Remove my saved details from this device.” You can remove cart and wishlist items individually. Clearing this site’s browser storage also removes the local preview data.",
  ],
];
export function HelpPage() {
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs items={[{ label: "Help & FAQs" }]} />
      <section className="help-hero">
        <p className="eyebrow">A LITTLE HELP GOES A LONG WAY</p>
        <h1>How can we help you smile?</h1>
        <p>Everything you need to find your way around our little world.</p>
      </section>
      <div className="help-shortcuts">
        <Link href="/track-order">
          <Package size={25} />
          <div>
            <h2>Track an order</h2>
            <p>Find your delivery updates</p>
          </div>
          <ArrowRight />
        </Link>
        <Link href="/policies/returns">
          <Heart size={25} />
          <div>
            <h2>Returns & cancellations</h2>
            <p>Understand the next steps</p>
          </div>
          <ArrowRight />
        </Link>
        <Link href="/contact">
          <Mail size={25} />
          <div>
            <h2>Get in touch</h2>
            <p>A little support, when you need it</p>
          </div>
          <ArrowRight />
        </Link>
      </div>
      <section className="faq-list">
        <h2>A few helpful answers</h2>
        {faqs.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <ChevronDown size={16} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
export function AboutPage() {
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs items={[{ label: "Our story" }]} />
      <article className="info-page">
        <p className="eyebrow">HELLO FROM UNIQUE KIDS ZONE</p>
        <h1>
          A little world.
          <br />A whole lot of happiness.
        </h1>
        <p className="lead">
          Growing up is made of little moments. The first favourite toy. A new
          discovery. A big, proud smile. We’re creating a place to celebrate
          every one of them.
        </p>
        <div
          className="about-visual"
          role="img"
          aria-label="Two happy children playing with a teddy bear and colourful toys"
        />
        <h2>For the joy of growing up</h2>
        <p>
          Unique Kids Zone brings together toys, baby essentials, kids fashion
          and little everyday favourites in one easy-to-explore place. Our aim
          is simple: make finding something special feel as joyful as giving it.
        </p>
        <div className="about-values">
          <div>
            <Heart size={25} />
            <h2>Little hearts first</h2>
            <p>
              A shopping experience built around children, families and the
              moments they share.
            </p>
          </div>
          <div>
            <Lightbulb size={25} />
            <h2>Room to discover</h2>
            <p>
              A world of imagination, curiosity and playful possibilities for
              every stage.
            </p>
          </div>
          <div>
            <Sparkles size={25} />
            <h2>Everyday little joys</h2>
            <p>
              From a useful essential to a lovely surprise, the little things
              make a difference.
            </p>
          </div>
        </div>
        <p>
          Our store is currently in design preview. The official catalogue and
          store services are being prepared.
        </p>
        <Link className="primary-button" href="/products">
          Explore our little world <ArrowRight size={17} />
        </Link>
      </article>
    </main>
  );
}
export function ContactPage() {
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs items={[{ label: "Contact us" }]} />
      <article className="info-page">
        <p className="eyebrow">LET’S MAKE THINGS A LITTLE EASIER</p>
        <h1>A little help. A friendly hello.</h1>
        <p className="lead">
          We want every visit to feel easy and welcoming. Here’s where you’ll
          find the right way to get in touch.
        </p>
        <div className="contact-options">
          <div>
            <HelpCircle size={29} />
            <h2>Need a quick answer?</h2>
            <p>
              Find answers about this preview, your saved wishlist, cart and
              guest details.
            </p>
            <Link className="text-link" href="/help">
              Visit Help & FAQs <ArrowRight size={15} />
            </Link>
          </div>
          <div>
            <Phone size={29} />
            <h2>Customer care</h2>
            <p>Call or message {storeContact.name} for help with products and store enquiries.</p>
            <p><a className="text-link" href={storeContact.phoneHref}>{storeContact.phone} <Phone size={15} /></a></p>
            <a className="text-link" href={storeContact.whatsappHref} target="_blank" rel="noopener noreferrer">Chat on WhatsApp <MessageCircle size={16} /></a>
          </div>
        </div>
        <div className="policy-note">
          <MapPin size={22} />
          <h2>{storeContact.name}</h2>
          <p>{storeContact.address}</p>
        </div>
      </article>
    </main>
  );
}
export function TrackOrderPage() {
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs items={[{ label: "Track your order" }]} />
      <section className="help-hero">
        <p className="eyebrow">LITTLE JOYS, ON THEIR WAY</p>
        <h1>Follow your little delivery</h1>
        <p>Order and courier updates will appear here when the store opens.</p>
      </section>
      <form
        className="track-form"
        onSubmit={(e) => {
          e.preventDefault();
          setMessage(
            "No orders have been placed in this design preview. Live tracking will be available after ordering and shipping are connected.",
          );
        }}
      >
        <h2>Find your order</h2>
        <label className="form-field">
          Order number
          <input
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="Your order reference"
            maxLength={80}
            required
          />
        </label>
        <label className="form-field">
          Email address
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email used for your order"
            required
          />
        </label>
        <button className="primary-button" type="submit">
          <Truck size={16} /> Check order status
        </button>
        {message && (
          <p className="field-note" role="status">
            {message}
          </p>
        )}
        <p className="field-note">
          Preview only. This form does not contact a courier or store your
          email.
        </p>
      </form>
    </main>
  );
}
export const policyContent: Record<
  string,
  { title: string; intro: string; sections: { title: string; text: string }[] }
> = {
  shipping: {
    title: "Shipping & delivery",
    intro: "A little clarity for every delivery.",
    sections: [
      {
        title: "Before the store opens",
        text: "Courier providers, serviceable PIN codes, delivery timelines and charges are being configured. Approved shipping terms will be published before any orders are accepted.",
      },
      {
        title: "What this preview shows",
        text: "The cart illustrates delivery at ₹49 below a ₹999 product subtotal, and free delivery at or above that subtotal. These are sample design rules, not a published shipping commitment.",
      },
      {
        title: "PIN-code checks",
        text: "PIN entry in this preview checks the format only. It does not confirm delivery availability or estimate an arrival date.",
      },
    ],
  },
  returns: {
    title: "Returns, refunds & cancellations",
    intro: "Simple, clear information for the moments plans change.",
    sections: [
      {
        title: "Policy publication",
        text: "The store owner’s approved return window, eligible categories, cancellation rules and refund process will be published before checkout opens.",
      },
      {
        title: "Current design preview",
        text: "No real orders or payments are accepted in this preview. Cart removal only changes the items saved in your browser; it does not cancel an actual order.",
      },
      {
        title: "Future order support",
        text: "Eligible cancellation and return requests will be accessible from My orders once the store services are connected.",
      },
    ],
  },
  privacy: {
    title: "Privacy & website terms",
    intro: "A little transparency about this local preview.",
    sections: [
      {
        title: "Data saved on your device",
        text: "The local preview saves cart items, wishlist selections, recently viewed products, a preview coupon and any guest address you enter in this browser’s local storage. These details are not linked to a registered account.",
      },
      {
        title: "Your control",
        text: "You can remove individual shopping items, clear guest details from My account, or clear this website’s browser storage. Avoid entering sensitive personal details on a shared device.",
      },
      {
        title: "No purchase contract in this preview",
        text: "Products, artwork, prices, ratings and promotions are samples. Payments and order placement are disabled. Nothing shown constitutes an accepted order or verified product specification.",
      },
      {
        title: "Published policies at launch",
        text: "A complete owner-approved privacy policy and terms of sale, including business identity, data retention, service providers and contact information, must be published before live commerce begins.",
      },
    ],
  },
};
export function PolicyPage({ slug }: { slug: string }) {
  const content = policyContent[slug];
  return (
    <main id="main" className="container page-content">
      <Breadcrumbs items={[{ label: content.title }]} />
      <article className="info-page">
        <p className="eyebrow">GOOD TO KNOW</p>
        <h1>{content.title}</h1>
        <p className="lead">{content.intro}</p>
        <div className="policy-note">
          <strong>Design preview information</strong>
          <p>
            This page explains the current preview. It is not the final legal or
            commercial policy for the live store.
          </p>
        </div>
        {content.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.text}</p>
          </section>
        ))}
        <Link href="/help" className="text-link">
          More helpful answers <ArrowRight size={16} />
        </Link>
      </article>
    </main>
  );
}
