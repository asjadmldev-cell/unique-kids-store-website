import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  // Keep the prelaunch application out of search results until the storefront ships.
  return { rules: { userAgent: "*", disallow: "/" } };
}
