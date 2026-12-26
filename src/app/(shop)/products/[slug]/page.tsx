import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/storefront/product-detail";
import { getStoreCatalog } from "@/server/catalog";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title:
      (await getStoreCatalog()).products.find((p) => p.slug === slug)?.name ||
      "Product not found",
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = (await getStoreCatalog()).products.find(
    (p) => p.slug === slug,
  );
  if (!product) notFound();
  return <ProductDetail key={product.id} product={product} />;
}
