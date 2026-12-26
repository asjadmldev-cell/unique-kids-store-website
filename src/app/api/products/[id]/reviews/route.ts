import { z } from "zod";
import { getDatabase } from "@/server/db";
import { getCustomerSession } from "@/server/customer";
import { authRateLimitStorage } from "@/server/auth-rate-limit";
import { localOtpOrigins } from "@/server/local-otp";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const input = z.object({ rating: z.number().int().min(1).max(5), body: z.string().trim().min(10).max(2000) });
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

async function visibleProduct(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  return getDatabase().product.findFirst({
    where: { id, status: "PUBLISHED", deletedAt: null, ...(process.env.NODE_ENV === "production" ? { isDemo: false } : {}), variants: { some: { active: true, isDefault: true } } },
    select: { id: true },
  });
}

export async function GET(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    if (!await visibleProduct(id)) return json({ error: "Reviews are unavailable for this product." }, 404);
    const customer = await getCustomerSession(request.headers);
    const requestedPage = Number(new URL(request.url).searchParams.get("page") || 1);
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 10000) : 1;
    const db = getDatabase();
    const where = { productId: id, status: "APPROVED" as const };
    const [reviews, groups, ownReview] = await Promise.all([
      db.review.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 10, skip: (page - 1) * 10, select: { id: true, rating: true, body: true, createdAt: true, customer: { select: { name: true } } } }),
      db.review.groupBy({ by: ["rating"], where, _count: { _all: true } }),
      customer ? db.review.findUnique({ where: { customerId_productId: { customerId: customer.id, productId: id } }, select: { rating: true, body: true, status: true } }) : null,
    ]);
    const total = groups.reduce((sum, group) => sum + group._count._all, 0);
    return json({ reviews: reviews.map(({ customer: author, ...review }) => ({ ...review, name: author.name || "Customer" })), total, average: total ? groups.reduce((sum, group) => sum + group.rating * group._count._all, 0) / total : 0, distribution: [1, 2, 3, 4, 5].map(rating => groups.find(group => group.rating === rating)?._count._all || 0), page, ownReview });
  } catch {
    return json({ error: "Unable to load reviews. Please try again." }, 503);
  }
}

export async function POST(request: Request, context: Context) {
  const origins = [new URL(process.env.APP_URL || request.url).origin, ...localOtpOrigins()];
  if (!origins.includes(request.headers.get("origin") || "")) return json({ error: "Invalid request origin." }, 403);
  try {
    const customer = await getCustomerSession(request.headers);
    if (!customer) return json({ error: "Please log in to write a review." }, 401);
    const { id } = await context.params;
    if (!await visibleProduct(id)) return json({ error: "This product is not available for reviews." }, 404);
    const raw = await request.text();
    if (raw.length > 12000) return json({ error: "Review is too long." }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return json({ error: "Invalid review." }, 400); }
    const parsed = input.safeParse(body);
    if (!parsed.success) return json({ error: "Choose 1–5 stars and write a review of 10–2,000 characters." }, 400);
    const limit = await authRateLimitStorage.consume(`product-review:${customer.id}`, { window: 60, max: 10 });
    if (!limit.allowed) return json({ error: "Please wait a minute before submitting another review." }, 429);
    const db = getDatabase();
    // A customer can update their own review, but cannot override a moderation decision.
    const existing = await db.review.findUnique({ where: { customerId_productId: { customerId: customer.id, productId: id } }, select: { id: true, status: true } });
    if (existing && existing.status !== "APPROVED") return json({ error: "Your review is being moderated and cannot be edited right now." }, 409);
    if (existing) {
      const updated = await db.review.updateMany({ where: { id: existing.id, customerId: customer.id, status: "APPROVED" }, data: parsed.data });
      if (!updated.count) return json({ error: "This review cannot be edited right now." }, 409);
      return json({ success: true, id: existing.id });
    }
    const review = await db.review.create({ data: { customerId: customer.id, productId: id, ...parsed.data, status: "APPROVED" }, select: { id: true } });
    return json({ success: true, id: review.id }, 201);
  } catch {
    return json({ error: "Could not save your review. Please try again." }, 503);
  }
}
