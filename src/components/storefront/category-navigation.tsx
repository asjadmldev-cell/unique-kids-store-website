"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useCatalog } from "@/features/storefront/catalog-context";
import { ProductArt } from "./common";
import { useNavigationLanguage } from "./header-tools";
import styles from "./category-navigation.module.css";

export function CategoryNavigation() {
  const { categories } = useCatalog();
  const { language } = useNavigationLanguage();
  const [edges, setEdges] = useState({ start: true, end: true });
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    const update = () => setEdges({ start: element.scrollLeft < 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer.disconnect(); element.removeEventListener("scroll", update); };
  }, [categories]);

  function scroll(direction: number) {
    const element = rail.current;
    if (element) element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return (
    <nav className={styles.navigation} aria-label="Main navigation">
      <div className={styles.strip}>
        <div className={`container ${styles.stripInner}`}>
          <div className={styles.railWrap}>
            <div className={styles.rail} ref={rail} aria-label="Shop by category">
              {categories.map(category => <Link className={styles.category} key={category.slug} href={`/products?category=${category.slug}`}>
                <span className={styles.art}><ProductArt src={category.imageUrl} index={category.image} label={category.name} /></span>
                <span>{category.name}</span>
              </Link>)}
            </div>
            {!edges.start && <button className={`${styles.scroll} ${styles.previous}`} aria-label="Previous categories" onClick={() => scroll(-1)}><ChevronLeft size={19} /></button>}
            {!edges.end && <button className={`${styles.scroll} ${styles.next}`} aria-label="More categories" onClick={() => scroll(1)}><ChevronRight size={19} /></button>}
          </div>
          <Link className={styles.seeAll} href="/categories">{language === "hi" ? "सभी देखें" : "See all"}<ArrowRight size={18} /></Link>
        </div>
      </div>
    </nav>
  );
}
