"use client";
import { useCatalog } from "@/features/storefront/catalog-context";
import { generatedLegacyImages } from "@/features/storefront/generated-product-images";
import { optimizedImageUrl } from "@/features/storefront/optimized-images";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Share2,
  Star,
  X,
} from "lucide-react";
import { createContext, useContext, useRef, useState } from "react";
import {
  discount,
  formatPrice,
  type Product,
} from "@/features/storefront/catalog";
import { shopActions, useShop } from "@/features/storefront/store";
import cardStyles from "./product-card.module.css";
import { ProductShareProvider, useProductShare } from "./product-share";

const NotifyContext = createContext<(message: string) => void>(() => {});
export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = (text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 3500);
  };
  return (
    <NotifyContext.Provider value={notify}>
      <ProductShareProvider>
      {children}
      <div
        className={`shop-toast ${message ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        <ShoppingBag size={18} />
        <span>{message}</span>
        <button
          onClick={() => setMessage("")}
          aria-label="Dismiss notification"
        >
          <X size={16} />
        </button>
      </div>
      </ProductShareProvider>
    </NotifyContext.Provider>
  );
}
export const useNotify = () => useContext(NotifyContext);
export function ProductArt({
  index,
  src,
  label,
  className = "",
  style = {},
}: {
  index: number;
  src?: string;
  label: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const originalSource = src || generatedLegacyImages[index];
  const imageSource = originalSource ? optimizedImageUrl(originalSource) : undefined;
  const atlasMatch = imageSource?.match(/^(\/images\/(?:optimized\/)?catalogue\/[a-z0-9.-]+\.(?:png|webp))#ukz-tile=(\d+)$/);
  const atlasIndex = atlasMatch ? Number(atlasMatch[2]) : -1;
  const isAtlas = atlasIndex >= 0 && atlasIndex < 25;
  return (
    <div
      role="img"
      aria-label={label}
      className={`product-art ${className}`}
      style={{
        backgroundImage: isAtlas
          ? `url(${JSON.stringify(atlasMatch![1])})`
          : imageSource
          ? `url(${JSON.stringify(imageSource)})`
          : index < 0
            ? "none"
            : "url(/images/product-atlas.png)",
        backgroundSize: isAtlas ? "500% 500%" : imageSource ? "contain" : "400% 300%",
        backgroundRepeat: "no-repeat",
        backgroundPosition: isAtlas
          ? `${(atlasIndex % 5) * 25}% ${Math.floor(atlasIndex / 5) * 25}%`
          : imageSource
          ? "center"
          : `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 50}%`,
        ...style,
      }}
    />
  );
}
export function Price({
  product,
  large = false,
}: {
  product: Product;
  large?: boolean;
}) {
  return (
    <div className={`price ${large ? "price-large" : ""}`}>
      <strong>{formatPrice(product.price)}</strong>
      {product.mrp > product.price && <del>{formatPrice(product.mrp)}</del>}
      {discount(product) > 0 && <span>{discount(product)}% off</span>}
    </div>
  );
}
export function ProductCard({ product }: { product: Product }) {
  const state = useShop();
  const notify = useNotify();
  const liked = state.wishlist.includes(product.id);
  const openShare = useProductShare();
  return (
    <article className={`product-card ${cardStyles.card}`}>
      <div className="product-card-image">
        <Link
          href={`/products/${product.slug}`}
          prefetch={false}
          aria-label={`View ${product.name}`}
        >
          <ProductArt
            src={product.imageUrl}
            index={product.image}
            label={product.name}
          />
        </Link>
        <button className={cardStyles.share} aria-label={`Share ${product.name}`} aria-haspopup="dialog" onClick={() => openShare(product)}>
          <Share2 size={18} />
        </button>
        <button
          className={`heart-button ${liked ? "liked" : ""}`}
          aria-label={`${liked ? "Remove" : "Save"} ${product.name} ${liked ? "from" : "to"} wishlist`}
          aria-pressed={liked}
          onClick={() => {
            shopActions.wishlist(product.id);
            notify(
              liked ? "Removed from your wishlist" : "Saved to your wishlist",
            );
          }}
        >
          <Bookmark size={18} fill={liked ? "currentColor" : "none"} />
        </button>
        {product.badge && !product.demo && (
          <span className="product-label">{product.badge}</span>
        )}
      </div>
      <div className="product-card-body">
        <Link href={`/products/${product.slug}`} prefetch={false} className="product-name" title={product.name}>
          {product.name}
        </Link>
        {(product.live && !product.customerReviews) || product.reviews === 0 ? (
          <div className="rating">
            <small>
              {product.demo
                ? product.imageUrl?.includes("#ukz-tile=") ? "Demo · AI-generated image" : "Demo · Illustrative image"
                : "No reviews yet"}
            </small>
          </div>
        ) : (
          <div className="rating">
            <span>
              <Star size={11} fill="currentColor" /> {product.rating.toFixed(1)}
            </span>
            <small>
              ({product.reviews}){" "}
              <span className="sr-only">{product.customerReviews ? "customer reviews" : "sample ratings"}</span>
              {product.demo && (product.imageUrl?.includes("#ukz-tile=") ? " · AI image" : " · Demo image")}
            </small>
          </div>
        )}
        <Price product={product} />
        <button
          className="add-to-cart"
          disabled={product.live && !product.stock}
          onClick={() => {
            shopActions.add(product.id, product.options[0]);
            notify(`${product.name} added to your bag`);
          }}
        >
          <ShoppingCart size={18} />{" "}
          {product.live && !product.stock ? "Out of stock" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}
export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  label = "View all",
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  label?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="section-description">{description}</p>}
      </div>
      <div className="section-actions">
        {children}
        {href && (
          <Link className="text-link" href={href}>
            {label}
            <ArrowRight size={17} />
          </Link>
        )}
      </div>
    </div>
  );
}
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <Link href="/">Home</Link>
      {items.map((item, i) => (
        <span key={i}>
          <span aria-hidden="true">/</span>
          {item.href ? (
            <Link href={item.href}>{item.label}</Link>
          ) : (
            <span aria-current="page">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
export function Quantity({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="quantity-control">
      <button
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={14} />
      </button>
      <span aria-live="polite">{value}</span>
      <button
        aria-label="Increase quantity"
        disabled={value >= 10}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
export function EmptyState({
  title,
  description,
  icon = "bag",
}: {
  title: string;
  description: string;
  icon?: "bag" | "heart";
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        {icon === "heart" ? <Heart size={38} /> : <ShoppingBag size={38} />}
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      <Link className="primary-button" href="/products">
        Discover something lovely <ArrowRight size={17} />
      </Link>
    </div>
  );
}
export function CategoryCards() {
  const { categories } = useCatalog();
  return (
    <div className="category-grid">
      {categories.map((c) => (
        <Link
          href={`/products?category=${c.slug}`}
          key={c.slug}
          className="category-tile"
        >
          <div className="category-art-wrap">
            <ProductArt src={c.imageUrl} index={c.image} label={c.name} />
          </div>
          <span>{c.name}</span>
        </Link>
      ))}
    </div>
  );
}
