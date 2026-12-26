"use client";
import { HomepageHero } from "./home-hero";
import { HomeCollections } from "./home-collections";
import { useCatalog } from "@/features/storefront/catalog-context";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ages } from "@/features/storefront/catalog";
import { useShop } from "@/features/storefront/store";
import categoryStyles from "./home-categories.module.css";
import cardStyles from "./product-card.module.css";
import {
  CategoryCards,
  ProductArt,
  ProductCard,
  SectionHeading,
} from "./common";

export function HomeStorefront() {
  const { products, banners } = useCatalog();
  const state = useShop();
  const recent = state.recent
    .map((id) => products.find((p) => p.id === id))
    .filter((p) => p !== undefined)
    .slice(0, 6);
  return (
    <main id="main" className={`home-main ${cardStyles.catalog}`}>
      {banners.length > 0 && (
        <section
          className="container managed-banners"
          aria-label="Store offers"
        >
          {banners.map((b) => (
            <Link key={b.id} href={b.ctaDestination ?? "/products"}>
              <div
                role="img"
                aria-label={b.alt}
                style={{
                  backgroundImage: `url(${JSON.stringify(b.desktopUrl)})`,
                }}
              />
              <span>
                <b>{b.title}</b>
                {b.subtitle && <small>{b.subtitle}</small>}
                <strong>{b.ctaText ?? "Shop now"} →</strong>
              </span>
            </Link>
          ))}
        </section>
      )}
      <HomepageHero />
      <section className={`category-section ${categoryStyles.section}`} aria-label="Shop by Category">
        <div className="container">
          <SectionHeading
            title="Shop by Category"
            href="/categories"
            label="See all"
          />
          <CategoryCards />
        </div>
      </section>
      <HomeCollections />
      <section className="container section">
        <div className="discovery-banners">
          <Link
            href="/products?category=learning"
            className="discovery-banner learning-banner"
          >
            <div>
              <span className="eyebrow">SMALL HANDS, BIG IDEAS</span>
              <h2>
                Play today.
                <br />
                Discover tomorrow.
              </h2>
              <p>Make every moment a learning moment.</p>
              <span className="white-button">
                Explore learning toys <ArrowRight size={16} />
              </span>
            </div>
            <ProductArt index={6} label="Colourful building block castle" />
            <span className="banner-sparkle" aria-hidden="true">
              ✦
            </span>
          </Link>
          <Link
            href="/products?category=kids-toys"
            className="discovery-banner cuddle-banner"
          >
            <div>
              <span className="eyebrow">A HUG THEY CAN KEEP</span>
              <h2>
                Meet their new
                <br />
                best friend.
              </h2>
              <p>Soft, snuggly & full of personality.</p>
              <span className="white-button">
                Find a cuddle buddy <ArrowRight size={16} />
              </span>
            </div>
            <ProductArt index={0} label="Honey teddy bear" />
          </Link>
        </div>
      </section>
      <section className="age-section section">
        <div className="container">
          <SectionHeading
            eyebrow="GROWING UP, ONE LITTLE JOY AT A TIME"
            title="Just right for their age"
            description="Find the perfect playmate for every stage."
          />
          <div className="age-grid">
            {ages.map((a) => (
              <Link
                href={`/products?age=${a.id}`}
                key={a.id}
                style={{ background: a.color }}
                className="age-card"
              >
                <ProductArt index={a.image} label={a.caption} />
                <div>
                  <h3>{a.name}</h3>
                  <p>{a.caption}</p>
                </div>
                <span>
                  <ArrowRight size={18} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      {recent.length > 0 && (
        <section className="container section">
          <SectionHeading
            title="A second little look?"
            description="The lovely things you recently explored."
          />
          <div className="product-grid home-product-grid">
            {recent.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
