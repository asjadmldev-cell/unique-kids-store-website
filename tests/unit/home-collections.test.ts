import { describe, expect, it } from "vitest";
import { products } from "../../src/features/storefront/catalog";
import { buildHomeCollections, shoppingCollections } from "../../src/features/storefront/home-collections";
import { canonicalCategory } from "../../src/features/storefront/demo-catalog";

describe("homepage collections", () => {
  it("organises the demo catalogue into five distinct groups of twenty", () => {
    const collections = buildHomeCollections(products);
    expect(collections).toHaveLength(5);
    collections.forEach(collection => expect(collection.products).toHaveLength(20));
    expect(new Set(collections.flatMap(collection => collection.products.map(product => product.id))).size).toBe(100);
    expect(collections.find(collection => collection.id === "budget-buys")!.products.every(product => product.price < 1000)).toBe(true);
    for (const [id, key] of [["learning-play", "learning"], ["toys-playtime", "playtime"]]) {
      expect(collections.find(collection => collection.id === id)!.products.every(product => shoppingCollections[key].categories.includes(canonicalCategory(product.category)))).toBe(true);
    }
  });
  it("does not duplicate or invent products when the catalogue is small or empty", () => {
    expect(buildHomeCollections([]).flatMap(collection => collection.products)).toEqual([]);
    const small = products.slice(0, 3);
    const selected = buildHomeCollections(small).flatMap(collection => collection.products);
    expect(selected).toHaveLength(3);
    expect(new Set(selected.map(product => product.id)).size).toBe(3);
  });
});
