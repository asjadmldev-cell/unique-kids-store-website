import type { Metadata } from "next";
import "./admin.css";
export const metadata: Metadata = {
  title: "Store Admin | Unique Kids Zone",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="admin-root">{children}</div>;
}
