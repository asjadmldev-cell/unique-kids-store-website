import { test, expect } from "@playwright/test";

test("homepage, product artwork and responsive navigation", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Happy New Year",
  );
  await expect(page.locator(".category-tile")).toHaveCount(13);
  await expect(page.locator(".home-collection")).toHaveCount(5);
  await expect(page.locator(".collection-grid .product-card")).toHaveCount(100);
  for (const collection of await page.locator(".home-collection").all()) {
    await expect(collection.locator(".product-card")).toHaveCount(20);
  }
  await expect(page.locator(".discovery-categories")).toHaveCount(0);
  for (const asset of ["/images/product-atlas.png", "/images/hero-kids.png"])
    expect((await page.request.get(asset)).status()).toBe(200);
  await page
    .getByRole("button", { name: "Show collection 2", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Winter wonders.",
  );
  await page
    .getByRole("button", { name: "Show collection 1", exact: true })
    .click();
  if (testInfo.project.name === "mobile") {
    await expect(
      page.getByRole("navigation", { name: "Mobile navigation" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    await expect(page.locator("dialog.mobile-drawer")).toBeVisible();
    await page.getByRole("button", { name: "Close menu", exact: true }).click();
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/home-${testInfo.project.name}.png`,
    fullPage: false,
  });
  expect(errors).toEqual([]);
});

test("search, category and sorting show relevant products", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  const search = page
    .getByRole("searchbox")
    .or(page.getByRole("textbox", { name: "Search products" }));
  await search.fill("Cuddle Buddy");
  await expect(page.locator(".search-suggestions")).toBeVisible();
  await search.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Results for",
  );
  await expect(page.locator(".listing-product-grid .product-card")).toHaveCount(
    1,
  );
  await page.goto("/products");
  if (testInfo.project.name === "mobile")
    await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByRole("radio", { name: /^(Soft Toys|Kids Toys)$/ }).check();
  if (testInfo.project.name === "mobile")
    await page.getByRole("button", { name: /Show 25 finds/ }).click();
  await expect(page.locator(".listing-product-grid .product-card")).toHaveCount(
    25,
  );
  await page.goto("/products");
  await page.getByLabel("Sort products").selectOption("price-low");
  await expect(
    page.locator(".listing-product-grid .product-card").first(),
  ).toContainText("₹249");
  await expect(page.locator(".listing-product-grid .product-card")).toHaveCount(
    25,
  );
  await page.getByRole("button", { name: /Discover more/ }).click();
  await expect(page.locator(".listing-product-grid .product-card")).toHaveCount(
    50,
  );
});

test("wishlist and cart persist, quantity and coupon update totals", async ({
  page,
}) => {
  await page.goto("/products/cuddle-buddy-teddy-bear");
  await page
    .getByRole("button", { name: "Save to wishlist", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add to cart", exact: true })
    .first()
    .click();
  await page.goto("/wishlist");
  await expect(page.locator(".wishlist-grid .product-card")).toHaveCount(1);
  await page.goto("/cart");
  await expect(page.locator(".cart-item")).toHaveCount(1);
  await expect(page.locator(".summary-total")).toContainText("₹848");
  await page
    .getByRole("button", { name: "Increase quantity", exact: true })
    .click();
  await expect(page.locator(".summary-total")).toContainText("₹1,598");
  await page.getByLabel("A little extra happiness").fill("LITTLE10");
  await page.getByRole("button", { name: "Apply code", exact: true }).click();
  await expect(page.locator(".summary-total")).toContainText("₹1,438.20");
  await page.reload();
  await expect(page.locator(".quantity-control span")).toHaveText("2");
  await page
    .getByRole("button", { name: "Save for later", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A little empty, a lot of possibility" }),
  ).toBeVisible();
});

test("product details and address review work without creating orders", async ({
  page,
}, testInfo) => {
  await page.goto("/products/cloud-soft-baby-sleepsuit");
  await page.getByRole("button", { name: "3–6 months", exact: true }).click();
  await page
    .getByRole("button", { name: "View full product image", exact: true })
    .click();
  await expect(page.getByRole("dialog", { name: "Full product image" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Details", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText("3–6 months");
  await page
    .getByRole("button", { name: "Review checkout", exact: true })
    .click();
  for (const [label, value] of Object.entries({
    "Full name": "Preview Tester",
    "Mobile number": "9876543210",
    "Email address": "preview@example.com",
    Address: "Test address, not a real delivery",
    "PIN code": "110001",
    "Town / city": "New Delhi",
    State: "Delhi",
  }))
    await page.getByLabel(label, { exact: true }).fill(value);
  await page
    .getByRole("button", { name: "Save & review your bag", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Payment", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("No payment is being collected", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".review-item")).toContainText("3–6 months");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/checkout-${testInfo.project.name}.png`,
    fullPage: true,
  });
  await page.goto("/account/addresses");
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(
    "Preview Tester",
  );
});

test("informational pages, empty states and navigation render correctly", async ({
  page,
}) => {
  for (const route of [
    "/categories",
    "/login",
    "/account",
    "/account/orders",
    "/help",
    "/about",
    "/contact",
    "/track-order",
    "/policies/shipping",
    "/policies/returns",
    "/policies/privacy",
  ]) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("main")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto("/help");
  await page
    .getByText("Can I place an order right now?", { exact: true })
    .click();
  await expect(
    page.getByText(/You’re exploring the local design preview/),
  ).toBeVisible();
  await page.goto("/products?q=nonexistent-kids-product");
  await expect(
    page.getByRole("heading", { name: "No little finds just yet" }),
  ).toBeVisible();
});
