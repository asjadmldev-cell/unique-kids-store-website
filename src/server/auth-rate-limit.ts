import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabase } from "./db";
export const authRateLimitStorage = {
  async consume(key: string, rule: { window: number; max: number }) {
    const db = getDatabase();
    const now = new Date();
    const expires = new Date(now.getTime() + rule.window * 1000);
    const rows = await db.$queryRaw<
      { count: number }[]
    >`INSERT INTO "RateLimitBucket" (id,key,count,"expiresAt","createdAt","updatedAt") VALUES (${randomUUID()}::uuid,${key},1,${expires},${now},${now}) ON CONFLICT (key) DO UPDATE SET count=CASE WHEN "RateLimitBucket"."expiresAt"<=${now} THEN 1 ELSE "RateLimitBucket".count+1 END,"expiresAt"=CASE WHEN "RateLimitBucket"."expiresAt"<=${now} THEN ${expires} ELSE "RateLimitBucket"."expiresAt" END,"updatedAt"=${now} WHERE "RateLimitBucket"."expiresAt"<=${now} OR "RateLimitBucket".count<${rule.max} RETURNING count`;
    if (rows.length) return { allowed: true, retryAfter: 0 };
    const bucket = await db.rateLimitBucket.findUnique({ where: { key } });
    return {
      allowed: false,
      retryAfter: Math.max(
        1,
        Math.ceil(
          ((bucket?.expiresAt.getTime() ?? expires.getTime()) - now.getTime()) /
            1000,
        ),
      ),
    };
  },
};
