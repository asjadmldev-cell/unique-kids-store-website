import { z } from "zod";
import { getAuth } from "@/server/auth";
import { getDatabase } from "@/server/db";
import {
  localOtpDelivery,
  localOtpEnabled,
  localOtpOrigins,
} from "@/server/local-otp";
import { authRateLimitStorage } from "@/server/auth-rate-limit";
export const dynamic = "force-dynamic";
const input = z.object({
  action: z.enum(["send", "verify"]),
  name: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  code: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
});
export async function POST(request: Request) {
  const noCache = { "Cache-Control": "no-store" };
  if (!localOtpEnabled())
    return Response.json(
      {
        error:
          "Local OTP login is not enabled. SMS sign-in will be available after the SMS service is connected.",
      },
      { status: 503, headers: noCache },
    );
  if (!localOtpOrigins().includes(request.headers.get("origin") ?? ""))
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers: noCache },
    );
  if (Number(request.headers.get("content-length") ?? 0) > 3000)
    return Response.json({ error: "Request too large." }, { status: 413 });
  try {
    const parsed = input.safeParse(await request.json());
    if (!parsed.success)
      return Response.json(
        { error: "Enter your name and a valid 10-digit Indian mobile number." },
        { status: 400, headers: noCache },
      );
    const data = parsed.data,
      phone = `+91${data.phone}`;
    const existing = await getDatabase().user.findUnique({
      where: { phoneNumber: phone },
      select: {
        status: true,
        customer: { select: { active: true } },
        _count: { select: { roles: true } },
      },
    });
    if (
      existing &&
      (existing.status !== "ACTIVE" ||
        existing.customer?.active === false ||
        existing._count.roles > 0)
    )
      return Response.json(
        { error: "This account cannot use customer OTP login." },
        { status: 403, headers: noCache },
      );
    const rule =
      data.action === "send" ? { window: 30, max: 1 } : { window: 60, max: 8 };
    const limit = await authRateLimitStorage.consume(
      `customer-otp:${data.action}:${phone}`,
      rule,
    );
    if (!limit.allowed)
      return Response.json(
        {
          error: `Please wait ${limit.retryAfter} seconds before trying again.`,
          retryAfter: limit.retryAfter,
        },
        {
          status: 429,
          headers: { ...noCache, "Retry-After": String(limit.retryAfter) },
        },
      );
    return await localOtpDelivery.run({ name: data.name }, async () => {
      if (data.action === "send") {
        const daily = await authRateLimitStorage.consume(
          `customer-otp:hour:${phone}`,
          { window: 3600, max: 10 },
        );
        if (!daily.allowed)
          return Response.json(
            { error: "OTP request limit reached. Please try again later." },
            { status: 429, headers: noCache },
          );
        const response = await getAuth().api.sendPhoneNumberOTP({
          body: { phoneNumber: phone },
          headers: request.headers,
          asResponse: true,
        });
        if (!response.ok)
          return Response.json(
            { error: "Could not create an OTP. Please try again." },
            { status: 400, headers: noCache },
          );
        return Response.json(
          {
            localCode: localOtpDelivery.getStore()?.code,
            expiresIn: 300,
            resendAfter: 30,
            mode: "local",
            message: "Local OTP generated. No SMS was sent.",
          },
          { headers: noCache },
        );
      }
      if (!data.code)
        return Response.json(
          { error: "Enter the six-digit OTP." },
          { status: 400, headers: noCache },
        );
      const response = await getAuth().api.verifyPhoneNumber({
        body: {
          phoneNumber: phone,
          code: data.code,
          disableSession: false,
          updatePhoneNumber: false,
        },
        headers: request.headers,
        asResponse: true,
      });
      if (!response.ok)
        return Response.json(
          {
            error:
              "That OTP is incorrect or has expired. Check the code or request another one.",
          },
          { status: 400, headers: noCache },
        );
      const result = await response.json();
      const customer = await getDatabase().customer.findUniqueOrThrow({
        where: { userId: result.user.id },
        include: {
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
      const headers = new Headers(noCache);
      for (const cookie of response.headers.getSetCookie())
        headers.append("set-cookie", cookie);
      return Response.json(
        {
          success: true,
          user: {
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
            orderCount: customer._count.orders,
            orders: customer.orders.map((o) => ({
              ...o,
              total: o.total.toString(),
              placedAt: o.placedAt.toISOString(),
            })),
          },
        },
        { headers },
      );
    });
  } catch {
    return Response.json(
      { error: "Unable to complete login. Please try again." },
      { status: 400, headers: noCache },
    );
  }
}
