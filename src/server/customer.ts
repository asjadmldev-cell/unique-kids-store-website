import "server-only";
import { getAuth } from "./auth";
import { getDatabase } from "./db";
import type { CustomerSession } from "@/features/storefront/customer-types";
export async function getCustomerSession(
  headers: Headers,
): Promise<CustomerSession | null> {
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET) return null;
  const session = await getAuth().api.getSession({ headers });
  if (!session) return null;
  const customer = await getDatabase().customer.findUnique({
    where: { userId: session.user.id },
    include: {
      user: { select: { status: true, phoneNumberVerified: true } },
      _count: { select: { orders: true } },
      orders: {
        take: 20,
        orderBy: { placedAt: "desc" },
        select: {
          id: true,
          number: true,
          status: true,
          total: true,
          placedAt: true,
        },
      },
    },
  });
  if (
    !customer?.active ||
    customer.user?.status !== "ACTIVE" ||
    !customer.user.phoneNumberVerified
  )
    return null;
  return {
    id: customer.id,
    name: customer.name ?? session.user.name,
    phone: customer.phone ?? "",
    email: customer.email,
    orderCount: customer._count.orders,
    orders: customer.orders.map((o) => ({
      ...o,
      total: o.total.toString(),
      placedAt: o.placedAt.toISOString(),
    })),
  };
}
