import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { setTimeout as pause } from "node:timers/promises";

const require = createRequire(import.meta.url);
const probe = createServer();
await new Promise((resolve, reject) => {
  probe.once("error", reject);
  probe.listen(0, "127.0.0.1", resolve);
});
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));

const env = {
  ...process.env,
  NODE_ENV: "production",
  LOCAL_CUSTOMER_OTP: "true",
  NEXT_TELEMETRY_DISABLED: "1",
  APP_URL: "https://example.com",
  DATABASE_URL: "",
  BETTER_AUTH_URL: "",
  BETTER_AUTH_SECRET: "",
  RAZORPAY_KEY_ID: "",
  RAZORPAY_KEY_SECRET: "",
  RAZORPAY_WEBHOOK_SECRET: "",
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_API_KEY: "",
  CLOUDINARY_API_SECRET: "",
  RESEND_API_KEY: "",
  EMAIL_FROM: "",
};
const child = spawn(
  process.execPath,
  [
    require.resolve("next/dist/bin/next"),
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  { env, stdio: ["ignore", "pipe", "pipe"] },
);
let output = "";
child.stdout.on("data", (chunk) => {
  output = (output + chunk).slice(-4_000);
});
child.stderr.on("data", (chunk) => {
  output = (output + chunk).slice(-4_000);
});
const exited = new Promise((resolve) => child.once("exit", resolve));
const origin = `http://127.0.0.1:${port}`;
const request = (path) =>
  fetch(`${origin}${path}`, { signal: AbortSignal.timeout(5_000) });

try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null)
      throw new Error(`Production server exited: ${output}`);
    try {
      ready = (await request("/api/health")).ok;
    } catch {
      /* Wait for startup only. */
    }
    if (ready) break;
    await pause(100);
  }
  assert(ready, "Production server did not start in time");
  const home = await request("/");
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /Happy New Year/);
  assert.equal((html.match(/data-collection="/g) ?? []).length, 5);
  assert.equal((html.match(/<article class="product-card /g) ?? []).length, 100);
  assert.doesNotMatch(html, /New products for this collection are on their way/);
  assert.match(html, /\/images\/optimized\/catalogue\//);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.equal(home.headers.get("x-content-type-options"), "nosniff");
  assert.equal(home.headers.get("x-frame-options"), "DENY");
  assert.equal(home.headers.get("x-powered-by"), null);
  const otp = await fetch(`${origin}/api/customer/otp`, {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "send", name: "Test", phone: "9876500101" }),
  });
  assert.equal(otp.status, 503);
  assert.equal((await otp.json()).localCode, undefined);
  const health = await request("/api/health");
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });
  assert.equal(health.headers.get("cache-control"), "no-store");
  const database = await request("/api/health/ready");
  assert.equal(database.status, 503);
  assert.deepEqual(await database.json(), { status: "unavailable" });
  const robots = await request("/robots.txt");
  assert.equal(robots.status, 200);
  assert.match(await robots.text(), /Disallow: \//);
  const admin = await request("/admin");
  assert.equal(admin.status, 200);
  assert.match(admin.url, /\/admin\/login$/);
  assert.equal((await request("/api/admin/products")).status, 401);
  for (const route of [
    "/products",
    "/products/cloud-comfort-feeding-set",
    "/categories",
    "/cart",
    "/wishlist",
    "/checkout",
    "/account",
    "/help",
    "/about",
    "/contact",
    "/track-order",
    "/policies/privacy",
  ]) {
    assert.equal((await request(route)).status, 200, `${route} should render`);
  }
  for (const route of ["/not-a-real-page", "/.env", "/.local/admin-access.txt"])
    assert.equal((await request(route)).status, 404);
  console.log(
    "HTTP smoke checks passed: home, metadata, headers, liveness, unavailable database, robots, admin and unknown routes.",
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
  await exited;
}
