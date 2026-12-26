import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { getAdmin } from "@/server/auth";
import { sectionPermissions } from "@/server/admin";
import { AdminPortal } from "@/components/admin/portal";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const user = await getAdmin(await headers());
  if (!user) redirect("/admin/login");
  const parts = (await params).section ?? [];
  const section = parts[0] ?? "dashboard";
  if (parts.length > 1 || !sectionPermissions[section]) notFound();
  if (!user.permissions.includes(sectionPermissions[section])) {
    const first = Object.keys(sectionPermissions).find((k) =>
      user.permissions.includes(sectionPermissions[k]),
    );
    if (first) redirect(`/admin/${first}`);
    redirect("/admin/login");
  }
  return <AdminPortal section={section} user={user} />;
}
