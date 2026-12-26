import { test, expect } from "@playwright/test";

test("header preferences, location, updates and account destinations work", async ({
  page,
}, testInfo) => {
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto("/");
  const header = page.locator(".commerce-header");
  await expect(
    header.getByRole("link", { name: "Vendor Login", exact: true }),
  ).toHaveAttribute("href", "/admin/login");
  await expect(
    header.getByRole("link", { name: "Track Your Order", exact: true }),
  ).toHaveAttribute("href", "/track-order");
  await expect(
    header.getByRole("link", { name: "Cart", exact: true }),
  ).toHaveAttribute("href", "/cart");
  await expect(
    header.getByRole("link", { name: "Wishlist", exact: true }),
  ).toHaveAttribute("href", "/wishlist");
  await header
    .getByRole("button", { name: "Select location", exact: true })
    .click();
  const location = page.getByRole("dialog", { name: "Delivery location" });
  await location.getByLabel("Delivery PIN code").fill("110001");
  await location.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    header.getByRole("button", { name: "110001", exact: true }),
  ).toBeVisible();
  await header
    .getByRole("button", { name: "Choose navigation language" })
    .click();
  await page
    .locator("#header-language-menu")
    .getByRole("button", { name: "हिन्दी", exact: true })
    .click();
  await expect(
    header.getByRole("link", { name: "ऑर्डर ट्रैक करें", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    header.getByRole("button", { name: "Login / Signup", exact: true }),
  ).toHaveText("लॉगिन");
  await header
    .getByRole("button", { name: "Choose navigation language" })
    .click();
  await page
    .locator("#header-language-menu")
    .getByRole("button", { name: "English", exact: true })
    .click();
  await header.getByRole("button", { name: "Choose currency" }).click();
  await expect(page.locator("#header-currency-menu")).toContainText(
    "Indian rupees",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("#header-currency-menu")).toHaveCount(0);
  await header.getByRole("button", { name: "Store notifications" }).click();
  await expect(page.locator("#header-updates-menu")).toContainText(
    "New Year collection",
  );
  await expect(page.locator("#header-updates-menu")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/header-updates-${testInfo.project.name}.png`,
    animations: "disabled",
  });
  await header.getByRole("button", { name: "Close store updates" }).click();
  await header
    .getByRole("button", { name: "Login / Signup", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Customer login" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close login", exact: true }).click();
  await header
    .getByRole("link", { name: "Track Your Order", exact: true })
    .click();
  await expect(page).toHaveURL(/\/track-order$/);
  expect(errors).toEqual([]);
});
