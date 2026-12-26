import { getCustomerSession } from "@/server/customer";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return Response.json(
    { user: await getCustomerSession(request.headers) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
