"use client";
import { createContext, useContext } from "react";
import { products, categories, type Product } from "./catalog";
export type StoreCatalog = {
  products: Product[];
  categories: typeof categories;
  live: boolean;
  banners: {
    id: string;
    title: string;
    subtitle: string | null;
    desktopUrl: string;
    alt: string;
    ctaText: string | null;
    ctaDestination: string | null;
  }[];
  profile: {
    name?: string;
    supportEmail?: string;
    phone?: string;
    address?: string;
  } | null;
};
export const defaultCatalog: StoreCatalog = {
  products,
  categories,
  live: false,
  banners: [],
  profile: null,
};
const Context = createContext<StoreCatalog>(defaultCatalog);
export function CatalogProvider({
  value,
  children,
}: {
  value: Omit<StoreCatalog, "products" | "categories"> & Partial<Pick<StoreCatalog, "products" | "categories">>;
  children: React.ReactNode;
}) {
  return <Context.Provider value={{ ...value, products: value.products ?? products, categories: value.categories ?? categories }}>{children}</Context.Provider>;
}
export const useCatalog = () => useContext(Context);
