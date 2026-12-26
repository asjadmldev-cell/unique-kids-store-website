"use client";
import Link from "next/link";
import { ArrowRight, BookOpen, Flame, Gift, Sparkles, Tag } from "lucide-react";
import { useCatalog } from "@/features/storefront/catalog-context";
import { buildHomeCollections } from "@/features/storefront/home-collections";
import { ProductCard } from "./common";
import styles from "./home-collections.module.css";

const icons = [Sparkles, Flame, Gift, Tag, BookOpen];

export function HomeCollections() {
  const { products } = useCatalog();
  const collections = buildHomeCollections(products);
  return <div className={styles.collections}>
    {collections.map((collection, index) => {
      const Icon = icons[index];
      return <section key={collection.id} className={`home-collection ${styles.section}`} aria-labelledby={`${collection.id}-title`} data-collection={collection.id}>
        <div className="container">
          <div className={styles.heading}>
            <div className={styles.titleGroup}>
              <span className={`${styles.icon} ${styles[collection.id]}`}><Icon size={22} aria-hidden="true" /></span>
              <div><h2 id={`${collection.id}-title`}>{collection.title}</h2><p>{collection.keywords}</p></div>
            </div>
            <div className={styles.actions}>
              <span>{collection.products.length} products</span>
              <Link href={collection.href} aria-label={`See all ${collection.title}`}>See all <ArrowRight size={17} /></Link>
            </div>
          </div>
          {collection.products.length ? <div className="product-grid home-product-grid collection-grid">
            {collection.products.map(product => <ProductCard key={product.id} product={product} />)}
          </div> : <p className="catalog-pending">New products for this collection are on their way.</p>}
        </div>
      </section>;
    })}
  </div>;
}
