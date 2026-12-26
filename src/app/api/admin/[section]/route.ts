import { getAdmin } from "@/server/auth";
import { AdminError, readAdmin, mutateAdmin } from "@/server/admin";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
export const dynamic = "force-dynamic";
function failure(error: unknown) {
  if (error instanceof SyntaxError)
    return Response.json(
      { error: "Send a valid JSON request." },
      { status: 400 },
    );
  if (error instanceof AdminError)
    return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof z.ZodError)
    return Response.json(
      { error: error.issues.map((i) => i.message).join(" ") },
      { status: 400 },
    );
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  )
    return Response.json(
      { error: "That SKU, slug or code already exists." },
      { status: 409 },
    );
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  )
    return Response.json(
      { error: "Record not found. Refresh and try again." },
      { status: 404 },
    );
  console.error(
    "Admin request failed",
    error instanceof Error ? error.name : "Unknown error",
  );
  return Response.json(
    { error: "Unable to complete this request. Please try again." },
    { status: 500 },
  );
}
export async function GET(
  request: Request,
  { params }: { params: Promise<{ section: string }> },
) {
  try {
    const user = await getAdmin(request.headers);
    if (!user)
      return Response.json({ error: "Sign in to continue." }, { status: 401 });
    const { section } = await params;
    const url = new URL(request.url);
    const page = Math.max(
      1,
      Math.min(10000, Number(url.searchParams.get("page")) || 1),
    );
    return Response.json(
      await readAdmin(
        section,
        user,
        (url.searchParams.get("q") ?? "").slice(0, 100),
        Math.floor(page),
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    if (
      request.headers.get("origin") !==
      new URL(process.env.APP_URL ?? request.url).origin
    )
      return Response.json(
        { error: "Invalid request origin." },
        { status: 403 },
      );
    if (Number(request.headers.get("content-length") ?? 0) > 50000)
      return Response.json({ error: "Request too large." }, { status: 413 });
    const user = await getAdmin(request.headers);
    if (!user)
      return Response.json({ error: "Sign in to continue." }, { status: 401 });
    return Response.json(await mutateAdmin(await request.json(), user));
  } catch (e) {
    return failure(e);
  }
}
