import { z } from "zod";

const optionalText = z.preprocess((v) => v === "" ? undefined : v, z.string().min(1).optional());
const postgresUrl = z.string().url().refine((value) => {
  const url = new URL(value);
  return ["postgres:", "postgresql:"].includes(url.protocol) && url.hostname.length > 0 && url.pathname.length > 1;
}, "Expected a PostgreSQL URL with a database name");
const httpUrl = z.string().url().refine((value) => ["http:", "https:"].includes(new URL(value).protocol), "Expected an HTTP(S) URL");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: httpUrl.default("http://localhost:3000"),
  DATABASE_URL: z.preprocess((v) => v === "" ? undefined : v, postgresUrl.optional()),
  BETTER_AUTH_SECRET: z.preprocess((v) => v === "" ? undefined : v, z.string().min(32).optional()),
  BETTER_AUTH_URL: z.preprocess((v) => v === "" ? undefined : v, httpUrl.optional()),
  RAZORPAY_KEY_ID: optionalText,
  RAZORPAY_KEY_SECRET: optionalText,
  RAZORPAY_WEBHOOK_SECRET: optionalText,
  CLOUDINARY_CLOUD_NAME: optionalText,
  CLOUDINARY_API_KEY: optionalText,
  CLOUDINARY_API_SECRET: optionalText,
  RESEND_API_KEY: optionalText,
  EMAIL_FROM: optionalText,
}).superRefine((env, ctx) => {
  const groups = [
    ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"],
    ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"],
    ["RESEND_API_KEY", "EMAIL_FROM"],
  ] as const;
  for (const group of groups) {
    if (group.some((key) => env[key])) {
      for (const key of group) if (!env[key]) ctx.addIssue({ code: "custom", path: [key], message: "Complete integration configuration required" });
    }
  }
  if (env.NODE_ENV === "production") {
    for (const key of ["APP_URL", "BETTER_AUTH_URL"] as const) {
      if (env[key] && new URL(env[key]).protocol !== "https:") ctx.addIssue({ code: "custom", path: [key], message: "HTTPS required in production" });
    }
  }
});

export type ServerEnvironment = z.infer<typeof schema>;

export function parseServerEnvironment(source: Record<string, string | undefined>): ServerEnvironment {
  const result = schema.safeParse(source);
  if (!result.success) {
    // Report only field names: validation errors must never reveal supplied secrets.
    const keys = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
    throw new Error(`Invalid environment configuration: ${keys.join(", ")}`);
  }
  return result.data;
}

export function requireDatabaseUrl(env: ServerEnvironment): string {
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is required for database operations");
  return env.DATABASE_URL;
}

export function requireAuthConfiguration(env: ServerEnvironment) {
  if (!env.BETTER_AUTH_SECRET || !env.BETTER_AUTH_URL || !env.DATABASE_URL) throw new Error("Authentication requires DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET");
  if (new URL(env.APP_URL).origin !== new URL(env.BETTER_AUTH_URL).origin) throw new Error("Authentication and application origins must match");
  return { secret: env.BETTER_AUTH_SECRET, baseURL: env.BETTER_AUTH_URL, databaseUrl: env.DATABASE_URL };
}
