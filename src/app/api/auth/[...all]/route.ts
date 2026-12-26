import { getDatabase } from "@/server/db";
import { getAuth } from "@/server/auth";
export const dynamic = "force-dynamic";
async function handler(request: Request) {
  // Customer OTP must pass through the local-only wrapper, including its validation and limits.
  const path = new URL(request.url).pathname;
  if (path.includes("/phone-number/") || path.endsWith("/sign-in/phone-number"))
    return Response.json({ message: "Use customer login." }, { status: 404 });
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET)
    return Response.json(
      { message: "Authentication is not configured." },
      { status: 503 },
    );
  const response = await getAuth().handler(request);
  if (
    request.method === "POST" &&
    new URL(request.url).pathname.endsWith("/sign-in/email")
  ) {
    const body = await response
      .clone()
      .json()
      .catch(() => null);
    await getDatabase().loginActivity.create({
      data: {
        outcome: response.ok ? "SUCCESS" : "FAILED",
        userId: response.ok ? body?.user?.id : undefined,
        userAgent: request.headers.get("user-agent")?.slice(0, 500),
      },
    });
  }
  return response;
}
export { handler as GET, handler as POST };
