import { headers } from "next/headers";
import { CustomerProvider } from "@/components/storefront/customer-login";
import { getCustomerSession } from "@/server/customer";
import { localOtpEnabled } from "@/server/local-otp";
import { StorefrontShell } from "@/components/storefront/shell";
import { CatalogProvider } from "@/features/storefront/catalog-context";
import { getStoreCatalog } from "@/server/catalog";
export const dynamic = "force-dynamic";
export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [catalogue, customer] = await Promise.all([
    getStoreCatalog(),
    getCustomerSession(await headers()),
  ]);
  return (
    <CatalogProvider value={catalogue}>
      <CustomerProvider initialUser={customer} localOtp={localOtpEnabled()}>
        <StorefrontShell>{children}</StorefrontShell>
      </CustomerProvider>
    </CatalogProvider>
  );
}
