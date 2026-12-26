"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check, ChevronRight, Heart, MapPin, Package, Share2, ShoppingCart, Truck, X, Zap, ZoomIn } from "lucide-react";
import { type Product } from "@/features/storefront/catalog";
import { useCatalog } from "@/features/storefront/catalog-context";
import { shopActions, useShop } from "@/features/storefront/store";
import { Breadcrumbs, Price, ProductArt, ProductCard, Quantity, SectionHeading, useNotify } from "./common";
import { useProductShare } from "./product-share";
import { ProductReviews, RatingStars, useProductReviews } from "./product-reviews";
import styles from "./product-detail.module.css";

const tabs = ["Description", "Details", "FAQs", "Reviews"] as const;

export function ProductDetail({ product }: { product: Product }) {
  const { products, categories } = useCatalog();
  const [option, setOption] = useState(product.options[0] || "Standard");
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Description");
  const [pin, setPin] = useState("");
  const [pinMessage, setPinMessage] = useState("");
  const zoomDialog = useRef<HTMLDialogElement>(null);
  const zoomTrigger = useRef<HTMLButtonElement>(null);
  const tabsSection = useRef<HTMLElement>(null);
  const state = useShop();
  const notify = useNotify();
  const share = useProductShare();
  const router = useRouter();
  const reviews = useProductReviews(product.id);
  const category = categories.find(c => c.slug === product.category);
  const liked = state.wishlist.includes(product.id);
  const unavailable = !!product.live && !product.stock;
  const gallery = product.images?.length ? product.images : [{ url: product.imageUrl, alt: product.name }];
  const image = gallery[selectedImage];
  const related = [...products.filter(p => p.id !== product.id && p.category === product.category), ...products.filter(p => p.id !== product.id && p.category !== product.category)].slice(0, 5);
  useEffect(() => { shopActions.view(product.id); }, [product.id]);
  useEffect(() => {
    if (!zoom || !zoomDialog.current) return;
    const dialog = zoomDialog.current;
    const trigger = zoomTrigger.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => { dialog.close(); document.body.style.overflow = overflow; trigger?.focus({ preventScroll: true }); };
  }, [zoom]);
  const add = () => {
    if (unavailable) return;
    shopActions.add(product.id, option, quantity);
    notify(`${quantity > 1 ? quantity + " × " : ""}${product.name} added to your bag`);
  };
  return <main id="main" className={styles.page}>
    <Breadcrumbs items={[{ label: category?.name || "Shop", href: `/products?category=${product.category}` }, { label: product.name }]} />
    <div className={styles.layout}>
      <div className={styles.gallery}>
        <div className={styles.thumbnails} aria-label="Product images">{gallery.map((item, index) => <button key={item.url || index} aria-label={`View product image ${index + 1}`} aria-pressed={selectedImage === index} className={selectedImage === index ? styles.activeThumbnail : ""} onClick={() => setSelectedImage(index)}><ProductArt src={item.url} index={product.image} label={item.alt} /></button>)}</div>
        <div className={styles.galleryCard}>
          <div className={styles.imageActions}><button aria-label={liked ? "Remove from wishlist" : "Save to wishlist"} aria-pressed={liked} onClick={() => { shopActions.wishlist(product.id); notify(liked ? "Removed from your wishlist" : "Saved to your wishlist"); }}><Bookmark size={21} fill={liked ? "currentColor" : "none"} /></button><button aria-label={`Share ${product.name}`} onClick={() => share(product)}><Share2 size={21} /></button></div>
          <button ref={zoomTrigger} className={styles.mainImage} aria-label="View full product image" onClick={() => setZoom(true)}><ProductArt src={image.url} index={product.image} label={image.alt} /><span><ZoomIn size={16} /> Click for full view</span></button>
          {!product.live && <p className={styles.imageNote}>{image.url?.includes("#ukz-tile=") ? "AI-generated product illustration" : "Illustrative product image"}</p>}
        </div>
      </div>
      <section className={styles.info} aria-label="Product details">
        <div className={styles.brand}><Package size={25} /><span>{product.brand}</span><ChevronRight size={18} /></div>
        <h1>{product.name}</h1>
        <div className={styles.ratingRow}><RatingStars rating={reviews.data?.average || 0} /><button onClick={() => { setTab("Reviews"); tabsSection.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>{reviews.data?.total ? `${reviews.data.average.toFixed(1)} · ${reviews.data.total} ${reviews.data.total === 1 ? "review" : "reviews"}` : "Be the first to review"}</button></div>
        <div className={styles.mainPrice}><Price product={product} large /></div>
        <p className={styles.summary}>{product.description || "Explore this product from the Unique Kids Zone collection."}</p>
        <div className={styles.highlights}><span><Package size={21} /><span>{category?.name || "Store collection"}</span></span><span><Heart size={21} /><span>{product.age}</span></span></div>
        <div className={styles.options}><h2>{product.category === "fashion" ? "Size" : "Select option"}: <span>{option}</span></h2><div>{(product.options.length ? product.options : ["Standard"]).map(item => <button key={item} aria-pressed={option === item} className={option === item ? styles.selectedOption : ""} onClick={() => setOption(item)}>{item}</button>)}</div></div>
        <form className={styles.delivery} onSubmit={event => { event.preventDefault(); setPinMessage(/^[1-9]\d{5}$/.test(pin) ? "Valid PIN format. Delivery availability will be confirmed when ordering opens." : "Please enter a valid 6-digit Indian PIN code."); }}><label htmlFor="product-pin"><MapPin size={18} /> Check delivery location</label><div><input id="product-pin" inputMode="numeric" maxLength={6} placeholder="Enter 6-digit PIN code" value={pin} onChange={event => setPin(event.target.value.replace(/\D/g, ""))} required /><button type="submit">Check PIN</button></div>{pinMessage && <p role="status">{pinMessage}</p>}</form>
      </section>
      <aside className={styles.buyPanel} aria-label="Purchase options">
        <Price product={product} large />
        <p className={styles.priceNote}>{product.live ? "Store catalogue price" : "Sample catalogue price"}</p>
        <div className={styles.deliveryInfo}><Truck size={27} /><div><strong>Delivery information</strong><p>Availability and charges will be confirmed when ordering opens.</p></div></div>
        <p className={styles.stock}>{product.live ? <><span className={unavailable ? styles.unavailable : styles.available} />{unavailable ? "Out of stock" : `${product.stock} available`}</> : <><Package size={18} /> Preview product</>}</p>
        <div className={styles.quantity}><label>Quantity</label><Quantity value={quantity} onChange={value => setQuantity(Math.min(value, product.live ? Math.max(1, product.stock || 0) : 10))} /></div>
        <p className={styles.selection}>Selected: <strong>{option}</strong></p>
        <button className={styles.cartButton} onClick={add} disabled={unavailable}><ShoppingCart size={21} /> {unavailable ? "Out of stock" : "Add to cart"}</button>
        <button className={styles.darkButton} disabled={unavailable} onClick={() => { add(); router.push("/checkout"); }}><Zap size={20} /> Review checkout</button>
        <p className={styles.checkoutNote}><Check size={16} /> Cart preview · Payments are not enabled yet</p>
      </aside>
    </div>
    <section className={styles.tabsSection} ref={tabsSection}>
      <div className={styles.tabs} role="tablist" aria-label="Product information">{tabs.map((item, index) => <button id={`product-tab-${item}`} key={item} role="tab" aria-selected={tab === item} aria-controls={`product-panel-${item}`} tabIndex={tab === item ? 0 : -1} onClick={() => setTab(item)} onKeyDown={event => { let next: number | undefined; if (event.key === "ArrowRight") next = (index + 1) % tabs.length; if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length; if (event.key === "Home") next = 0; if (event.key === "End") next = tabs.length - 1; if (next !== undefined) { event.preventDefault(); setTab(tabs[next]); document.getElementById(`product-tab-${tabs[next]}`)?.focus(); } }}>{item}{item === "Reviews" && <span>{reviews.data?.total || 0}</span>}</button>)}</div>
      <div className={styles.tabContent} role="tabpanel" id={`product-panel-${tab}`} aria-labelledby={`product-tab-${tab}`} tabIndex={0}>
        {tab === "Description" && <div className={styles.description}><h2>About this product</h2><p>{product.description || "Product description will be available soon."}</p>{product.details.length > 0 && <ul>{product.details.filter(detail => detail !== product.description).map(detail => <li key={detail}>{detail}</li>)}</ul>}</div>}
        {tab === "Details" && <div><h2>Product details</h2><dl className={styles.specs}>{[["Brand", product.brand], ["Category", category?.name || product.category], ["Suggested age", product.age], ["Selected option", option], ["Catalogue", product.live ? "Published store product" : "Sample product · details pending verification"]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>}
        {tab === "FAQs" && <div className={styles.faqs}><h2>Frequently asked questions</h2>{[["How do I choose the right option?", "Check the product details and suggested age above, then select an available option before adding the item to your cart."], ["Can I order this product now?", "You can explore products, save favourites and prepare your cart. Checkout and payments are not enabled yet."], ["Where can I check delivery and returns?", "Delivery availability, charges and return terms will be confirmed when the store opens for orders."], ["How can I write a review?", "Log in with your customer account, open Reviews, choose a rating and share your experience. You can update your review later."]].map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>}
        {tab === "Reviews" && <ProductReviews productId={product.id} reviews={reviews} />}
      </div>
    </section>
    <section className={styles.related}><SectionHeading title="Similar Products" description="More from their little world of favourites." href={`/products?category=${product.category}`} /><div className="product-grid home-product-grid">{related.map(item => <ProductCard product={item} key={item.id} />)}</div></section>
    <dialog ref={zoomDialog} className={styles.zoomDialog} aria-label="Full product image" onClose={() => setZoom(false)} onClick={event => { if (event.target === event.currentTarget) zoomDialog.current?.close(); }}>{zoom && <><button className={styles.closeZoom} aria-label="Close full image" autoFocus onClick={() => zoomDialog.current?.close()}><X size={24} /></button><ProductArt src={image.url} index={product.image} label={image.alt} /><p>{product.name}</p></>}</dialog>
  </main>;
}
