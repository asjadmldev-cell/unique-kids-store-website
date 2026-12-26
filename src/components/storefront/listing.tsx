"use client";
import { canonicalCategory } from "@/features/storefront/demo-catalog";
import { useCatalog } from "@/features/storefront/catalog-context";
import { shoppingCollections } from "@/features/storefront/home-collections";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Grid2X2,
  List,
  Search,
  SlidersHorizontal,
  X,
  ArrowRight,
} from "lucide-react";
import { ages, discount } from "@/features/storefront/catalog";
import { Breadcrumbs, ProductArt, ProductCard, SectionHeading } from "./common";

export type ListingFilters = {
  collection?: string;
  category?: string;
  q?: string;
  age?: string;
  sort?: string;
  budget?: string;
};
export function ProductListing({ initial }: { initial: ListingFilters }) {
  const { products, categories } = useCatalog();
  const maximumBudget = Math.max(
    20000,
    ...products.map((p) => Math.ceil(p.price / 1000) * 1000),
  );
  const [category, setCategory] = useState(
    canonicalCategory(initial.category || ""),
  );
  const [collection, setCollection] = useState(initial.collection || "");
  const collectionGroup = Object.hasOwn(shoppingCollections, collection) ? shoppingCollections[collection] : undefined;
  const [age, setAge] = useState(initial.age || "");
  const [sort, setSort] = useState(initial.sort || "popular");
  const [budget, setBudget] = useState(Number(initial.budget) || maximumBudget);
  const [brand, setBrand] = useState("");
  const [rating, setRating] = useState(false);
  const [grid, setGrid] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterPanel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!filterOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () =>
      Array.from(
        filterPanel.current?.querySelectorAll<HTMLElement>(
          "button, input, select, a[href]",
        ) || [],
      ).filter((element) => element.offsetParent !== null);
    focusable()[0]?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFilterOpen(false);
      if (event.key !== "Tab") return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keyboard);
      previousFocus?.focus();
    };
  }, [filterOpen]);
  const [visible, setVisible] = useState(25);
  const selected = categories.find((c) => c.slug === category);
  const brands = [...new Set(products.map((p) => p.brand))];
  const filtered = products.filter(
    (p) =>
      (!collectionGroup || collectionGroup.categories.includes(canonicalCategory(p.category))) &&
      (!category || p.category === category) &&
      (!age || p.ageGroup === age) &&
      p.price <= budget &&
      (!brand || p.brand === brand) &&
      (!rating || p.rating >= 4.8) &&
      (!initial.q ||
        `${p.name} ${p.brand} ${p.category} ${p.id}`
          .toLowerCase()
          .includes(initial.q.toLowerCase())),
  );
  const sorted = [...filtered].sort((a, b) =>
    sort === "price-low"
      ? a.price - b.price
      : sort === "price-high"
        ? b.price - a.price
        : sort === "rating"
          ? b.rating - a.rating
          : sort === "discount"
            ? discount(b) - discount(a)
            : sort === "new"
              ? products.indexOf(b) - products.indexOf(a)
              : b.reviews - a.reviews,
  );
  const clear = () => {
    setCollection("");
    setCategory("");
    setAge("");
    setBudget(maximumBudget);
    setBrand("");
    setRating(false);
    setVisible(25);
  };
  return (
    <main id="main" className="container listing-page">
      <Breadcrumbs
        items={[
          { label: "Shop", href: "/products" },
          ...(selected ? [{ label: selected.name }] : []),
        ]}
      />
      <div
        className="listing-banner"
        style={{ background: selected?.color || "#f3eafd" }}
      >
        <div>
          <p className="eyebrow">A LITTLE SOMETHING FOR EVERY LITTLE ONE</p>
          <h1>
            {initial.q
              ? `Results for “${initial.q}”`
              : selected?.name || collectionGroup?.title || "A world of little joys"}
          </h1>
          <p>
            {selected?.subtitle ||
              "Discover their next favourite toy, outfit or everyday essential."}
          </p>
        </div>
        <ProductArt
          src={selected?.imageUrl}
          index={selected?.image ?? 0}
          label={selected?.name || "Soft teddy bear"}
        />
      </div>
      <div className="listing-layout">
        <aside
          ref={filterPanel}
          className={`filter-sidebar ${filterOpen ? "filter-open" : ""}`}
          role={filterOpen ? "dialog" : undefined}
          aria-modal={filterOpen || undefined}
          aria-label={filterOpen ? "Product filters" : undefined}
        >
          <div className="filter-title">
            <h2>Filters</h2>
            <button onClick={clear}>Clear all</button>
            <button
              className="mobile-filter-close icon-button"
              aria-label="Close filters"
              onClick={() => setFilterOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
          <fieldset>
            <legend>Category</legend>
            <label>
              <input
                type="radio"
                name="category"
                checked={!category && !collectionGroup}
                onChange={() => { setCategory(""); setCollection(""); }}
              />{" "}
              All little joys
            </label>
            {categories.map((c) => (
              <label key={c.slug}>
                <input
                  type="radio"
                  name="category"
                  checked={category === c.slug}
                  onChange={() => {
                    setCategory(c.slug);
                    setCollection("");
                    setVisible(25);
                  }}
                />
                {c.name}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Price range</legend>
            <input
              aria-label="Maximum price"
              type="range"
              min={300}
              max={maximumBudget}
              step={100}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
            />
            <div className="range-labels">
              <span>₹0</span>
              <strong>Up to ₹{budget.toLocaleString("en-IN")}</strong>
            </div>
          </fieldset>
          <fieldset>
            <legend>Shop by age</legend>
            {ages.map((a) => (
              <label key={a.id}>
                <input
                  type="radio"
                  name="age"
                  checked={age === a.id}
                  onChange={() => setAge(a.id)}
                />
                {a.name}
              </label>
            ))}
            {age && (
              <button className="filter-reset" onClick={() => setAge("")}>
                Any age
              </button>
            )}
          </fieldset>
          <fieldset>
            <legend>Collection</legend>
            <select
              aria-label="Filter by collection"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            >
              <option value="">All collections</option>
              {brands.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </fieldset>
          <fieldset>
            <legend>Sample ratings</legend>
            <label>
              <input
                type="checkbox"
                checked={rating}
                onChange={(e) => setRating(e.target.checked)}
              />{" "}
              4.8 stars & above
            </label>
          </fieldset>
          <button
            className="primary-button apply-filters"
            onClick={() => setFilterOpen(false)}
          >
            Show {filtered.length} finds <ArrowRight size={16} />
          </button>
        </aside>
        <section className="listing-results">
          <div className="listing-toolbar">
            <div>
              <button
                className="filter-toggle outline-button"
                onClick={() => setFilterOpen(true)}
              >
                <SlidersHorizontal size={16} /> Filters
              </button>
              <span>
                <strong>{filtered.length}</strong> lovely finds
              </span>
            </div>
            <div>
              <label className="sort-label">
                Sort by{" "}
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="popular">Popularity</option>
                  <option value="new">New arrivals</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                  <option value="rating">Highest rated</option>
                  <option value="discount">Biggest savings</option>
                </select>
              </label>
              <div className="view-controls">
                <button
                  aria-label="Grid view"
                  aria-pressed={grid}
                  className={grid ? "active" : ""}
                  onClick={() => setGrid(true)}
                >
                  <Grid2X2 size={18} />
                </button>
                <button
                  aria-label="List view"
                  aria-pressed={!grid}
                  className={!grid ? "active" : ""}
                  onClick={() => setGrid(false)}
                >
                  <List size={18} />
                </button>
              </div>
            </div>
          </div>
          {(collectionGroup || category || age || brand || rating || budget < maximumBudget) && (
            <div className="active-filters">
              {collectionGroup && <button onClick={() => { setCollection(""); setVisible(25); }}>{collectionGroup.title}<X size={12} /></button>}
              {category && (
                <button onClick={() => setCategory("")}>
                  {selected?.name}
                  <X size={12} />
                </button>
              )}
              {age && (
                <button onClick={() => setAge("")}>
                  {ages.find((a) => a.id === age)?.name}
                  <X size={12} />
                </button>
              )}
              {brand && (
                <button onClick={() => setBrand("")}>
                  {brand}
                  <X size={12} />
                </button>
              )}
              {budget < maximumBudget && (
                <button onClick={() => setBudget(maximumBudget)}>
                  Under ₹{budget.toLocaleString("en-IN")}
                  <X size={12} />
                </button>
              )}
              {rating && (
                <button onClick={() => setRating(false)}>
                  4.8+ stars
                  <X size={12} />
                </button>
              )}
            </div>
          )}
          {sorted.length ? (
            <>
              <div
                className={`product-grid listing-product-grid ${!grid ? "list-view" : ""}`}
              >
                {sorted.slice(0, visible).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <div className="load-more">
                <p>
                  Showing {Math.min(visible, sorted.length)} of {sorted.length}{" "}
                  finds
                </p>
                {visible < sorted.length && (
                  <button
                    className="outline-button"
                    onClick={() => setVisible(visible + 25)}
                  >
                    Discover more <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">
                <Search size={34} />
              </div>
              <h2>No little finds just yet</h2>
              <p>
                Try a different search or loosen a filter. Their next favourite
                might be one click away.
              </p>
              {initial.q ? (
                <Link href="/products" className="primary-button">
                  Explore all products <ArrowRight size={16} />
                </Link>
              ) : (
                <button className="primary-button" onClick={clear}>
                  Reset filters
                </button>
              )}
            </div>
          )}
        </section>
      </div>
      {!sorted.length && products.length > 0 && (
        <section className="section">
          <SectionHeading title="A few other lovely ideas" />
          <div className="product-grid home-product-grid">
            {products.slice(0, 5).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
export function CategoriesPage() {
  const { categories } = useCatalog();
  return (
    <main id="main" className="container categories-page">
      <Breadcrumbs items={[{ label: "All categories" }]} />
      <div className="page-intro">
        <p className="eyebrow">SO MANY WAYS TO FIND A LITTLE JOY</p>
        <h1>What’s their next adventure?</h1>
        <p>From first cuddles to big imaginations. Explore it all.</p>
      </div>
      <div className="large-category-grid">
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/products?category=${c.slug}`}
            style={{ background: c.color }}
          >
            <ProductArt src={c.imageUrl} index={c.image} label={c.name} />
            <div>
              <h2>{c.name}</h2>
              <p>{c.subtitle}</p>
            </div>
            <ArrowRight size={22} />
          </Link>
        ))}
      </div>
      <section className="section">
        <SectionHeading title="A perfect fit for their age" />
        <div className="age-links">
          {ages.map((a) => (
            <Link href={`/products?age=${a.id}`} key={a.id}>
              {a.name}
              <ArrowRight size={16} />
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
