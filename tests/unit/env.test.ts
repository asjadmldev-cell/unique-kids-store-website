import { describe, expect, it } from "vitest";
import { parseServerEnvironment, requireAuthConfiguration, requireDatabaseUrl } from "@/server/env-schema";

describe("environment boundary", () => {
  it("allows the prelaunch page to build without integration secrets", () => {
    const env = parseServerEnvironment({ DATABASE_URL: "", BETTER_AUTH_SECRET: "" });
    expect(env.DATABASE_URL).toBeUndefined();
    expect(() => requireDatabaseUrl(env)).toThrow("DATABASE_URL is required");
    expect(() => requireAuthConfiguration(env)).toThrow("Authentication requires");
  });
  it("rejects non-PostgreSQL connections without disclosing credentials", () => {
    expect(() => parseServerEnvironment({ DATABASE_URL: "mysql://secret:password@localhost/store" })).toThrow(/^Invalid environment configuration: DATABASE_URL$/);
  });
  it("rejects partial payment configuration", () => {
    expect(() => parseServerEnvironment({ RAZORPAY_KEY_ID: "test-key" })).toThrow("RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET");
  });
  it("requires HTTPS in production", () => {
    expect(() => parseServerEnvironment({ NODE_ENV: "production", APP_URL: "http://shop.example.com" })).toThrow("APP_URL");
    expect(parseServerEnvironment({ NODE_ENV: "production", APP_URL: "https://shop.example.com" }).APP_URL).toBe("https://shop.example.com");
  });
  it("requires matching app and authentication origins", () => {
    const env = parseServerEnvironment({ APP_URL: "https://shop.example.com", BETTER_AUTH_URL: "https://other.example.com", BETTER_AUTH_SECRET: "a".repeat(32), DATABASE_URL: "postgresql://localhost/store" });
    expect(() => requireAuthConfiguration(env)).toThrow("origins must match");
  });
});
