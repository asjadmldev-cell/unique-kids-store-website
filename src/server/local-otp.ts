import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
export const localOtpDelivery = new AsyncLocalStorage<{
  name: string;
  code?: string;
}>();
export function localOtpEnabled() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.LOCAL_CUSTOMER_OTP !== "true"
  )
    return false;
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(
      new URL(process.env.APP_URL ?? "").hostname,
    );
  } catch {
    return false;
  }
}

export function localOtpOrigins(): string[] {
  if (!localOtpEnabled()) return [];
  const url = new URL(process.env.APP_URL!);
  return ["localhost", "127.0.0.1", "[::1]"].map(
    (host) => `${url.protocol}//${host}${url.port ? `:${url.port}` : ""}`,
  );
}
