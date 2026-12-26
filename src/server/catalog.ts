import "server-only";
import { cache } from "react";
import { getDatabase } from "./db";
import {
  products as previewProducts,
  categories as previewCategories,
  type Product,
} from "@/features/storefront/catalog";
import type { StoreCatalog } from "@/features/storefront/catalog-context";
import { generatedCategoryImages, generatedProductImage } from "@/features/storefront/generated-product-images";
export const getStoreCatalog = cache(async (): Promise<StoreCatalog> => {
  const fallback: StoreCatalog = {
    products: previewProducts,
    categories: previewCategories,
    live: false,
    banners: [],
    profile: null,
  };
  if (!process.env.DATABASE_URL) return fallback;
  const db = getDatabase();
  const now = new Date();
  const [records, cats, banners, profile, reviewGroups] = await Promise.all([
    db.product.findMany({
      where: {
        status: "PUBLISHED",
        ...(process.env.NODE_ENV === "production" ? { isDemo: false } : {}),
        deletedAt: null,
        variants: { some: { active: true, isDefault: true } },
      },
      orderBy: { createdAt: "desc" },
      include: {
        variants: {
          where: { active: true, isDefault: true },
          include: { inventory: true },
        },
        images: { orderBy: { sortOrder: "asc" } },
        categories: { include: { category: true } },
        brand: true,
      },
    }),
    db.category.findMany({
      where: { enabled: true, deletedAt: null },
      orderBy: { sortOrder: "asc" },
    }),
    db.banner.findMany({
      where: {
        enabled: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        title: true,
        subtitle: true,
        desktopUrl: true,
        alt: true,
        ctaText: true,
        ctaDestination: true,
      },
    }),
    db.storeSetting.findUnique({ where: { key: "store-profile" } }),
    db.review.groupBy({ by: ["productId"], where: { status: "APPROVED" }, _avg: { rating: true }, _count: { _all: true } }),
  ]);
  const ratings = new Map(reviewGroups.map(group => [group.productId, group]));
  const products: Product[] = records.map((p) => {
    const v = p.variants[0];
    const suppliedImages = p.images.filter(image => !p.isDemo || !image.url.startsWith("/images/demo-"));
    const generatedImage = p.isDemo ? generatedProductImage(p.slug) : undefined;
    const imageUrl = suppliedImages[0]?.url || generatedImage;
    const description =
      p.description &&
      typeof p.description === "object" &&
      !Array.isArray(p.description)
        ? String(p.description.text ?? "")
        : "";
    const meta =
      p.isDemo &&
      p.description &&
      typeof p.description === "object" &&
      !Array.isArray(p.description)
        ? p.description
        : {};
    return {
      id: p.id,
      slug: p.slug,
      name: p.title,
      category: p.categories[0]?.category.slug ?? "",
      brand: p.brand?.name ?? "Unique Kids Zone",
      price: Number(v.sellingPrice),
      mrp: Number(v.mrp),
      image: p.isDemo ? Number(meta.previewImage ?? -1) : -1,
      imageUrl,
      images: suppliedImages.length ? suppliedImages.map(image => ({ url: image.url, alt: image.alt || p.title })) : generatedImage ? [{ url: generatedImage, alt: `${p.title} — AI-generated product illustration` }] : [],
      stock: v.inventory ? v.inventory.onHand - v.inventory.reserved : 0,
      live: !p.isDemo,
      demo: p.isDemo,
      badge: p.isDemo ? "Demo" : undefined,
      age: p.isDemo
        ? String(meta.previewAge ?? "See product details")
        : p.ageMinMonths !== null
          ? `${p.ageMinMonths}+ months`
          : "See product details",
      ageGroup: p.isDemo ? String(meta.previewAgeGroup ?? "") : "",
      rating: ratings.get(p.id)?._avg.rating ?? 0,
      reviews: ratings.get(p.id)?._count._all ?? 0,
      customerReviews: true,
      color: "#f8f2fc",
      description,
      details:
        p.isDemo && Array.isArray(meta.previewDetails)
          ? meta.previewDetails.map(String)
          : description
            ? [description]
            : [],
      options:
        p.isDemo && Array.isArray(meta.previewOptions)
          ? meta.previewOptions.map(String)
          : [v.title ?? "Standard"],
    };
  });
  const categories = cats.map((c, i) => ({
    slug: c.slug,
    name: c.name,
    image: previewCategories.find((p) => p.slug === c.slug)?.image ?? i % 12,
    imageUrl:
      c.imageUrl && !c.imageUrl.startsWith("/images/demo-") ? c.imageUrl : generatedCategoryImages[c.slug] ?? previewCategories.find((p) => p.slug === c.slug)?.imageUrl,
    color: previewCategories[i % previewCategories.length].color,
    subtitle: c.description ?? "Explore the collection",
  }));
  return {
    products: products.length ? products : previewProducts,
    categories: categories.length ? categories : previewCategories,
    live: products.some((p) => p.live),
    banners,
    profile: (profile?.value as StoreCatalog["profile"]) ?? null,
  };
});
