import { headers } from "next/headers";
import { connection } from "next/server";
import { CustomerProvider } from "@/components/storefront/customer-login";
import { getCustomerSession } from "@/server/customer";
import { localOtpEnabled } from "@/server/local-otp";
import { StorefrontShell } from "@/components/storefront/shell";
import { CatalogProvider } from "@/features/storefront/catalog-context";
import { getStoreCatalog } from "@/server/catalog";
import { products, categories } from "@/features/storefront/catalog";
export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Database-backed stores remain request-time rendered. The bundled public
  // catalogue can be prerendered and served directly by the deployment CDN.
  if (process.env.DATABASE_URL) await connection();
  const [catalogue, customer] = await Promise.all([
    getStoreCatalog(),
    process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET
      ? headers().then(getCustomerSession)
      : Promise.resolve(null),
  ]);
  return (
    <CatalogProvider value={{ ...catalogue, products: catalogue.products === products ? undefined : catalogue.products, categories: catalogue.categories === categories ? undefined : catalogue.categories }}>
      <CustomerProvider initialUser={customer} localOtp={localOtpEnabled()}>
        <StorefrontShell>{children}</StorefrontShell>
      </CustomerProvider>
    </CatalogProvider>
  );
}
