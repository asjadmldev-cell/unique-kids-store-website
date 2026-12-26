import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { randomUUID, randomBytes } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { chromium, request, expect, type Browser } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { createDatabaseClient } from "../src/server/database-client";
const require = createRequire(import.meta.url);
const root = await mkdtemp(join(tmpdir(), "ukz-admin-test-")),
  pgdata = join(root, "data"),
  socket = join(root, "socket");
await mkdir(socket, { mode: 0o700 });
const tsconfig = await readFile("tsconfig.json", "utf8"),
  nextenv = await readFile("next-env.d.ts", "utf8");
let started = false,
  child: ReturnType<typeof spawn> | undefined,
  browser: Browser | undefined,
  db: ReturnType<typeof createDatabaseClient> | undefined,
  uploaded: string | undefined;
function run(command: string, args: string[], env = process.env) {
  const r = spawnSync(command, args, { env, encoding: "utf8" });
  if (r.status !== 0) throw Error(`${command} failed: ${r.stderr}`);
}
const probe = createServer();
await new Promise<void>((r) => probe.listen(0, "127.0.0.1", r));
const port = (probe.address() as { port: number }).port;
await new Promise<void>((r) => probe.close(() => r()));
const origin = `http://127.0.0.1:${port}`;
try {
  run("initdb", [
    "-D",
    pgdata,
    "-U",
    "ukz_test",
    "--auth-local=trust",
    "--auth-host=reject",
    "--encoding=UTF8",
    "--no-locale",
  ]);
  run("pg_ctl", [
    "-D",
    pgdata,
    "-l",
    join(root, "pg.log"),
    "-o",
    `-k ${socket} -c listen_addresses=''`,
    "-w",
    "start",
  ]);
  started = true;
  run("createdb", ["-h", socket, "-U", "ukz_test", "ukz_test"]);
  const url = `postgresql://ukz_test@localhost/ukz_test?host=${encodeURIComponent(socket)}`;
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    NODE_ENV: "development",
    UKZ_ADMIN_TEST: "1",
    LOCAL_CUSTOMER_OTP: "true",
    DATABASE_URL: url,
    APP_URL: origin,
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_SECRET: randomBytes(48).toString("base64url"),
    NEXT_TELEMETRY_DISABLED: "1",
  };
  run("npm", ["run", "db:deploy"], env);
  run("npm", ["run", "db:seed"], env);
  db = createDatabaseClient(url);
  const password = randomBytes(18).toString("base64url"),
    userId = randomUUID();
  const role = await db.role.findUniqueOrThrow({
    where: { name: "Super Admin" },
  });
  await db.user.create({
    data: {
      id: userId,
      name: "Test Administrator",
      email: "admin@test.local",
      emailVerified: true,
      roles: { create: { roleId: role.id } },
      accounts: {
        create: {
          providerId: "credential",
          accountId: userId,
          password: await hashPassword(password),
        },
      },
    },
  });
  child = spawn(
    process.execPath,
    [
      require.resolve("next/dist/bin/next"),
      "dev",
      "--webpack",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    { env, detached: true, stdio: ["ignore", "pipe", "pipe"] },
  );
  let serverOutput = "";
  child.stdout?.on(
    "data",
    (c) => (serverOutput = (serverOutput + c).slice(-4000)),
  );
  child.stderr?.on(
    "data",
    (c) => (serverOutput = (serverOutput + c).slice(-4000)),
  );
  let ready = false;
  for (let i = 0; i < 120; i++) {
    try {
      ready = (
        await fetch(`${origin}/api/health`, {
          signal: AbortSignal.timeout(1000),
        })
      ).ok;
    } catch {}
    if (ready) break;
    if (child.exitCode !== null) throw Error(serverOutput);
    await pause(500);
  }
  assert(ready, "Test web server did not start");
  console.log("Isolated database and web server ready.");
  const anonymous = await request.newContext({ baseURL: origin });
  assert.equal((await anonymous.get("/api/admin/products")).status(), 401);
  assert.equal(
    (
      await anonymous.post("/api/admin/save", {
        headers: { origin },
        data: { action: "stock", data: {} },
      })
    ).status(),
    401,
  );
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${origin}/admin`);
  await page.getByLabel("Email address").fill("admin@test.local");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in securely" }).click();
  await expect(
    page.getByRole("heading", { name: "Store overview", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Your next chapter starts here")).toBeVisible();
  console.log("Protected administrator login passed.");
  const api = context.request;
  const post = (
    action: string,
    data: unknown,
    extra: Record<string, string> = {},
  ) =>
    api.post(`${origin}/api/admin/save`, {
      headers: { origin, ...extra },
      data: { action, data },
    });
  const category = (
    await (await api.get(`${origin}/api/admin/categories`)).json()
  ).rows[0];
  assert.equal(
    (
      await post("category", {
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: "Test category",
        enabled: true,
        sortOrder: 0,
      })
    ).status(),
    200,
  );
  await page.goto(`${origin}/admin/products`);
  await page
    .getByRole("button", { name: "Add product", exact: true })
    .first()
    .click();
  await page
    .getByLabel("Product name", { exact: true })
    .fill("QA Rainbow Rings");
  await page.getByLabel("URL slug").fill("qa-rainbow-rings");
  await page.getByLabel("SKU", { exact: true }).fill("QA-RINGS-001");
  await page.getByLabel("Selling price (₹)", { exact: true }).fill("599");
  await page.getByLabel("MRP (₹)", { exact: true }).fill("799");
  await page.getByLabel("Category", { exact: true }).selectOption(category.id);
  await page
    .getByLabel("Description", { exact: true })
    .fill("A test product in an isolated database.");
  await page.getByLabel("Publication status").selectOption("PUBLISHED");
  await page
    .getByLabel("Image URL", { exact: true })
    .fill("/images/product-atlas.png");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByText("QA Rainbow Rings", { exact: true }),
  ).toBeVisible();
  console.log("Product form and category update passed.");
  const product = await db.product.findUniqueOrThrow({
    where: { slug: "qa-rainbow-rings" },
    include: { variants: { include: { inventory: true } } },
  });
  const inventory = product.variants[0].inventory!;
  const key = randomUUID();
  const stock = {
    id: inventory.id,
    delta: 12,
    note: "Received twelve QA units",
    operationKey: key,
  };
  assert.equal((await post("stock", stock)).status(), 200);
  assert.equal((await post("stock", stock)).status(), 200);
  assert.equal((await post("stock", { ...stock, delta: 15 })).status(), 409);
  assert.equal(
    (await db.inventory.findUniqueOrThrow({ where: { id: inventory.id } }))
      .onHand,
    12,
  );
  assert.equal(
    await db.inventoryMovement.count({ where: { inventoryId: inventory.id } }),
    1,
  );
  assert.equal(
    (
      await post("stock", { ...stock, delta: -13, operationKey: randomUUID() })
    ).status(),
    400,
  );
  await page.goto(`${origin}/products/qa-rainbow-rings`);
  await expect(
    page.getByRole("heading", { name: "QA Rainbow Rings", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Add to cart", exact: true })
    .first()
    .click();
  await page.goto(`${origin}/cart`);
  await expect(page.locator(".cart-item")).toContainText("QA Rainbow Rings");
  await expect(page.locator(".summary-total")).toContainText("₹648");
  await page.reload();
  await expect(page.locator(".cart-item")).toContainText("QA Rainbow Rings");
  console.log("Inventory invariants and storefront/cart checks passed.");
  const upload = await api.post(`${origin}/api/admin-upload`, {
    headers: { origin },
    multipart: {
      file: {
        name: "product.png",
        mimeType: "image/png",
        buffer: await readFile("public/images/hero-kids.png"),
      },
    },
  });
  assert.equal(upload.status(), 200);
  uploaded = (await upload.json()).url;
  assert.equal((await anonymous.get(`${origin}${uploaded}`)).status(), 200);
  assert.equal(
    (
      await post("banner", {
        title: "QA collection",
        subtitle: "Isolated test banner",
        desktopUrl: uploaded,
        alt: "Test artwork",
        ctaText: "Explore",
        ctaDestination: "/products",
        enabled: true,
        sortOrder: 0,
      })
    ).status(),
    200,
  );
  await page.goto(origin);
  await expect(page.locator(".managed-banners")).toContainText("QA collection");
  const productRole = await db.role.findUniqueOrThrow({
    where: { name: "Product Manager" },
  });
  const staffPassword = randomBytes(18).toString("base64url");
  assert.equal(
    (
      await post("staff", {
        name: "QA Product Manager",
        email: "manager@test.local",
        roleId: productRole.id,
        status: "ACTIVE",
        password: staffPassword,
      })
    ).status(),
    200,
  );
  const staff = await request.newContext({ baseURL: origin });
  assert.equal(
    (
      await staff.post("/api/auth/sign-in/email", {
        headers: { origin },
        data: { email: "manager@test.local", password: staffPassword },
      })
    ).status(),
    200,
  );
  assert.equal((await staff.get("/api/admin/products")).status(), 200);
  assert.equal((await staff.get("/api/admin/settings")).status(), 403);
  assert.equal(
    (
      await staff.post("/api/admin/save", {
        headers: { origin },
        data: { action: "settings", data: {} },
      })
    ).status(),
    403,
  );
  assert.equal(
    (
      await post("category", {}, { origin: "https://untrusted.example" })
    ).status(),
    403,
  );
  console.log("Image upload, banner and staff permission checks passed.");
  const customer = await db.customer.create({
    data: { name: "QA Customer", email: "customer@test.local" },
  });
  const cart = await db.cart.create({ data: { customerId: customer.id } });
  const checkout = await db.checkoutSession.create({
    data: {
      cartId: cart.id,
      customerId: customer.id,
      idempotencyKey: randomUUID(),
      expiresAt: new Date(Date.now() + 60000),
    },
  });
  const order = await db.order.create({
    data: {
      number: "QA-1001",
      idempotencyKey: randomUUID(),
      customerId: customer.id,
      checkoutId: checkout.id,
      status: "CONFIRMED",
      contactSnapshot: { name: "QA Customer" },
      shippingAddressSnapshot: { line1: "Test address" },
      subtotal: "599",
      total: "599",
      items: {
        create: {
          sku: "QA-RINGS-001",
          title: "QA Rainbow Rings",
          variantSnapshot: {},
          quantity: 1,
          unitPrice: "599",
          subtotal: "599",
          tax: "0",
          taxRate: "0",
          total: "599",
        },
      },
    },
  });
  for (const next of ["PROCESSING", "PACKED", "SHIPPED", "DELIVERED"])
    assert.equal(
      (
        await post("fulfill", {
          id: order.id,
          status: next,
          note: "QA workflow check",
          courier: "Test courier",
          trackingNumber: "QA-TRACK-01",
          operationKey: randomUUID(),
        })
      ).status(),
      200,
    );
  assert.equal(
    (await db.order.findUniqueOrThrow({ where: { id: order.id } })).status,
    "DELIVERED",
  );
  assert.equal(await db.orderEvent.count({ where: { orderId: order.id } }), 4);
  assert.equal(
    (await db.shipment.findFirstOrThrow({ where: { orderId: order.id } }))
      .status,
    "DELIVERED",
  );
  await mkdir("test-results", { recursive: true });
  await page.goto(`${origin}/admin/products`);
  await expect(
    page.getByText("QA Rainbow Rings", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/admin-products.png",
    fullPage: true,
  });
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const section of [
      "products",
      "categories",
      "inventory",
      "orders",
      "customers",
      "payments",
      "coupons",
      "banners",
      "reports",
      "team",
      "activity",
      "settings",
    ]) {
      await page.goto(`${origin}/admin/${section}`);
      await expect(page.locator(".a-loading")).not.toBeVisible();
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      ) {
        await page.screenshot({
          path: "test-results/admin-overflow.png",
          fullPage: true,
        });
        console.log(
          await page.evaluate(() =>
            Array.from(document.querySelectorAll("*"))
              .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
              .map((e) => ({
                tag: e.tagName,
                cls: e.className,
                width: e.getBoundingClientRect().width,
              }))
              .slice(0, 15),
          ),
        );
        throw Error(`Overflow: ${section} at ${width}`);
      }
      assert.equal(
        await page.locator(".a-error").count(),
        0,
        `Error on ${section}`,
      );
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open admin navigation" }).click();
  await expect(page.locator(".admin-drawer")).toBeVisible();
  await page.getByRole("button", { name: "Close navigation" }).click();
  assert.equal(errors.length, 0, errors.join("\n"));
  run(
    process.execPath,
    ["--import", "tsx", "scripts/seed-demo-catalog.ts", "--local-demo"],
    env,
  );
  assert.equal(await db.product.count({ where: { isDemo: true } }), 325);
  const demoCategories = await db.category.findMany({
    include: { products: { where: { product: { isDemo: true } } } },
  });
  assert.equal(
    demoCategories.filter((c) => c.products.length === 25).length,
    13,
  );
  const shopper = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const shop = await shopper.newPage();
  shop.setDefaultTimeout(20000);
  shop.on("pageerror", (e) => errors.push(e.message));
  await shop.goto(origin);
  await expect(shop.locator(".collection-grid .product-card")).toHaveCount(100);
  await expect(shop.locator(".category-tile")).toHaveCount(13);
  await shop
    .getByRole("button", { name: "Login / Signup", exact: true })
    .click();
  const modal = shop.getByRole("dialog", { name: "Customer login" });
  await expect(modal).toBeVisible();
  await shop.screenshot({ path: "test-results/customer-login-desktop.png" });
  await shop.setViewportSize({ width: 390, height: 844 });
  await shop.screenshot({ path: "test-results/customer-login-mobile.png" });
  assert(
    await shop.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await modal.getByLabel("Mobile number", { exact: true }).fill("9876500101");
  await modal
    .getByLabel("Your full name", { exact: true })
    .fill("Local Customer");
  await modal.getByRole("button", { name: "Get OTP", exact: true }).click();
  await expect(modal.getByTestId("local-otp")).toHaveText(/^\d{6}$/);
  const code = (await modal.getByTestId("local-otp").textContent())!;
  await expect(modal.getByLabel("Enter OTP", { exact: true })).toHaveValue(
    code,
  );
  const otp = (data: Record<string, string>) =>
    shopper.request.post(`${origin}/api/customer/otp`, {
      headers: { origin },
      data: { name: "Local Customer", phone: "9876500101", ...data },
    });
  assert.equal((await otp({ action: "send" })).status(), 429);
  assert.equal(
    (
      await otp({
        action: "verify",
        code: code === "000000" ? "111111" : "000000",
      })
    ).status(),
    400,
  );
  await modal
    .getByRole("button", { name: "Verify & login", exact: true })
    .click();
  await expect(
    modal.getByRole("heading", { name: "Login successful!", exact: true }),
  ).toBeVisible();
  await shop.screenshot({ path: "test-results/customer-login-success.png" });
  const session = await (
    await shopper.request.get(`${origin}/api/customer/session`)
  ).json();
  assert.equal(session.user.name, "Local Customer");
  assert.equal(session.user.phone, "+919876500101");
  assert.equal(session.token, undefined);
  assert.equal(
    (await shopper.request.get(`${origin}/api/admin/products`)).status(),
    401,
  );
  assert.equal(
    (
      await shopper.request.post(`${origin}/api/auth/phone-number/send-otp`, {
        headers: { origin },
        data: { phoneNumber: "+919876500101" },
      })
    ).status(),
    404,
  );
  assert.equal((await otp({ action: "verify", code })).status(), 400);
  await modal
    .getByRole("link", { name: "Go to my account", exact: true })
    .click();
  await shop.waitForURL(`${origin}/account`);
  await shop.reload();
  await expect(shop.locator("main")).toContainText("Local Customer");
  await shop.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    shop
      .locator("main")
      .getByRole("button", { name: "Login / Sign up", exact: true }),
  ).toBeVisible();
  assert.equal(
    (await (await shopper.request.get(`${origin}/api/customer/session`)).json())
      .user,
    null,
  );
  const expired = await (
    await otp({ action: "send", phone: "9876500102" })
  ).json();
  assert.match(expired.localCode, /^\d{6}$/);
  await db.verification.updateMany({
    where: { identifier: { contains: "9876500102" } },
    data: { expiresAt: new Date(Date.now() - 60000) },
  });
  assert.equal(
    (
      await otp({
        action: "verify",
        phone: "9876500102",
        code: expired.localCode,
      })
    ).status(),
    400,
  );
  await shop.goto(`${origin}/products?category=baby-walkers`);
  await expect(shop.locator(".listing-product-grid .product-card")).toHaveCount(
    25,
  );
  assert.equal(errors.length, 0, errors.join("\n"));
  await shopper.close();
  console.log(
    "Customer checks passed: 325 demos, 13 categories × 25, 100 homepage cards, local OTP autofill, incorrect/expired/consumed codes, resend limit, session persistence, logout and staff isolation.",
  );
  await staff.dispose();
  await anonymous.dispose();
  console.log(
    "Admin checks passed: protected login, category update, product publish + storefront/cart persistence, image upload, banner display, stock idempotency and bounds, role enforcement, CSRF, order fulfilment, and 12 pages at 3 widths.",
  );
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (child?.pid) {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {}
    await pause(800);
  }
  await db?.$disconnect();
  if (started) run("pg_ctl", ["-D", pgdata, "-m", "fast", "-w", "stop"]);
  await rm(root, { recursive: true, force: true });
  if (uploaded) await rm(resolve(".local", uploaded.slice(1)), { force: true });
  await writeFile("tsconfig.json", tsconfig);
  await writeFile("next-env.d.ts", nextenv);
  await rm(".local/admin-test-build", { recursive: true, force: true });
}
