import type { Metadata } from "next";
import { optimizedImageUrl } from "@/features/storefront/optimized-images";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Unique Kids Zone — Little things. Big joy.", template: "%s | Unique Kids Zone" },
  description: "Discover toys, baby essentials, kids fashion and little everyday joys at Unique Kids Zone.",
  icons: {
    icon: [{ url: optimizedImageUrl("/brand/favicon.png"), type: "image/png", sizes: "64x64" }],
    shortcut: optimizedImageUrl("/brand/favicon.png"),
    apple: [{ url: optimizedImageUrl("/brand/apple-touch-icon.png"), type: "image/png", sizes: "180x180" }],
  },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body className="font-sans antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:p-3 focus:text-white">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
