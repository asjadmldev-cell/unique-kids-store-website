import "dotenv/config";
import { createDatabaseClient } from "../src/server/database-client";
import {
  expandedDemoProducts,
  categories,
} from "../src/features/storefront/catalog";
if (
  process.env.NODE_ENV === "production" ||
  !process.argv.includes("--local-demo")
)
  throw Error(
    "Demo catalogue can only be populated explicitly in local development.",
  );
const url = process.env.DATABASE_URL;
if (
  !url ||
  !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)
)
  throw Error("A local database is required.");
const db = createDatabaseClient(url);
let created = 0;
try {
  for (const category of categories)
    await db.category.upsert({
      where: { slug: category.slug },
      create: {
        name: category.name,
        slug: category.slug,
        description: category.subtitle,
        enabled: true,
        sortOrder: categories.indexOf(category),
        imageUrl: category.imageUrl,
      },
      update: { enabled: true },
    });
  const categoryRows = await db.category.findMany();
  for (const [index, p] of expandedDemoProducts.entries()) {
    const existing = await db.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue;
    const category = categoryRows.find((c) => c.slug === p.category)!;
    await db.product.create({
      data: {
        title: p.name,
        slug: p.slug,
        isDemo: true,
        status: "PUBLISHED",
        publishedAt: new Date(),
        description: {
          text: p.description,
          previewImage: p.image,
          previewAge: p.age,
          previewAgeGroup: p.ageGroup,
          previewColor: p.color,
          previewOptions: p.options,
          previewDetails: p.details,
          previewOrder: index,
        },
        categories: { create: { categoryId: category.id } },
        images: p.imageUrl
          ? { create: { url: p.imageUrl, alt: p.name } }
          : undefined,
        variants: {
          create: {
            sku: `DEMO-UKZ-${String(index + 1).padStart(4, "0")}`,
            isDefault: true,
            active: true,
            sellingPrice: p.price,
            mrp: p.mrp,
            inventory: { create: { onHand: 0 } },
          },
        },
      },
    });
    created++;
  }
  const counts = await db.category.findMany({
    where: { slug: { in: categories.map((c) => c.slug) } },
    select: {
      name: true,
      _count: {
        select: { products: { where: { product: { isDemo: true } } } },
      },
    },
  });
  console.log(
    `Created ${created} demo products. Existing records preserved. No saleable stock was invented.`,
  );
  console.log(counts.map((c) => `${c.name}: ${c._count.products}`).join("\n"));
} finally {
  await db.$disconnect();
}
