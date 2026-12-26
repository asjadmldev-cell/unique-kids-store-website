import { canonicalCategory } from "./demo-catalog";
import type { Product } from "./catalog";

export type HomeCollection = {
  id: string;
  title: string;
  keywords: string;
  href: string;
  products: Product[];
};

export const shoppingCollections: Record<string, { title: string; categories: string[] }> = {
  playtime: { title: "Toys & Playtime", categories: ["kids-toys", "vehicles", "ride-on-toys", "outdoor-toys", "dolls"] },
  learning: { title: "Learning & Education", categories: ["learning-educational-toys", "construction-toys", "games"] },
};

// Interleave categories so a collection does not become twenty variations of one item.
function mixCategories(products: Product[]) {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    const key = canonicalCategory(product.category);
    const group = groups.get(key) ?? [];
    group.push(product);
    groups.set(key, group);
  }
  const result: Product[] = [];
  for (let index = 0; index < products.length; index++) {
    let found = false;
    for (const group of groups.values()) {
      if (group[index]) { result.push(group[index]); found = true; }
    }
    if (!found) break;
  }
  return result;
}

export function buildHomeCollections(products: Product[]): HomeCollection[] {
  const used = new Set<string>();
  function take(candidates: Product[]) {
    const selected = mixCategories(candidates).filter(product => !used.has(product.id)).slice(0, 20);
    selected.forEach(product => used.add(product.id));
    return selected;
  }
  // Reserve the specific edits first, then fill the broader collections without repeats.
  const learning = take(products.filter(product => shoppingCollections.learning.categories.includes(canonicalCategory(product.category))));
  const budget = take(products.filter(product => product.price < 1000).sort((a, b) => a.price - b.price));
  const playtime = take(products.filter(product => shoppingCollections.playtime.categories.includes(canonicalCategory(product.category))));
  const arrivals = take([...products].reverse());
  const trending = take(products);
  return [
    { id: "new-arrivals", title: "New Arrivals", keywords: "New kids toys, baby essentials & fresh finds", href: "/products?sort=new", products: arrivals },
    { id: "trending-now", title: "Trending Now", keywords: "Ride-on toys, kids fashion & everyday favourites", href: "/products", products: trending },
    { id: "toys-playtime", title: "Toys & Playtime", keywords: "Soft toys, dolls, toy cars & outdoor adventures", href: "/products?collection=playtime", products: playtime },
    { id: "budget-buys", title: "Budget Buys Under ₹1,000", keywords: "Affordable toys, little gifts & baby care essentials", href: "/products?budget=999", products: budget },
    { id: "learning-play", title: "Learning & Education", keywords: "Educational toys, building blocks, puzzles & games", href: "/products?collection=learning", products: learning },
  ];
}
