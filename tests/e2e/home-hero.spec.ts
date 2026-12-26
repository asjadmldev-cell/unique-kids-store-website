import { test, expect } from "@playwright/test";

test("all three banner collections rotate, pause and respect reduced motion", async ({
  page,
}, testInfo) => {
  test.setTimeout(90000);
  await page.clock.install();
  await page.goto("/");
  const main = page.locator(".ukz-hero-main");
  const side = page.locator(".ukz-promo");
  await expect(main).toHaveAttribute("data-slide", "0");
  await expect(side).toHaveCount(2);
  await page
    .getByRole("button", { name: "Show collection 2", exact: true })
    .click();
  await expect(main).toHaveAttribute("data-slide", "1");
  await page
    .getByRole("button", { name: "Show collection 1", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Search products", exact: true })
    .focus();
  await page.mouse.move(0, 0);
  await page.clock.fastForward(8000);
  await expect(main).toHaveAttribute("data-slide", "1");
  await expect(side.nth(0)).toHaveAttribute("data-slide", "1");
  await expect(side.nth(1)).toHaveAttribute("data-slide", "1");
  await page
    .getByRole("button", { name: "Pause banner rotation", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Search products", exact: true })
    .focus();
  await page.mouse.move(0, 0);
  await page.clock.fastForward(20000);
  await expect(main).toHaveAttribute("data-slide", "1");
  await expect(side.nth(0)).toHaveAttribute("data-slide", "1");
  await expect(side.nth(1)).toHaveAttribute("data-slide", "1");
  for (let i = 1; i <= 6; i++) {
    await page
      .getByRole("button", { name: `Show collection ${i}`, exact: true })
      .click();
    await expect(main).toHaveAttribute("data-slide", String(i - 1));
    if (i <= 4) {
      await page
        .getByRole("button", {
          name: `Playtime collection: show banner ${i}`,
          exact: true,
        })
        .click();
      await page
        .getByRole("button", {
          name: `Little essentials collection: show banner ${i}`,
          exact: true,
        })
        .click();
      await expect(side.nth(0)).toHaveAttribute("data-slide", String(i - 1));
      await expect(side.nth(1)).toHaveAttribute("data-slide", String(i - 1));
    }
    await expect
      .poll(() =>
        main
          .locator("img")
          .evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.clock.fastForward(700);
    await page.screenshot({
      animations: "disabled",
      path: `test-results/hero-${testInfo.project.name}-${i}.png`,
    });
  }
  await expect(main.locator("a.primary-button")).toHaveAttribute(
    "href",
    "/products?budget=1000",
  );
  await expect(side.nth(0).locator("a")).toHaveAttribute("href", "/products");
  await page
    .getByRole("button", { name: "Resume banner rotation", exact: true })
    .click();
  await page.clock.fastForward(8000);
  await expect(main).toHaveAttribute("data-slide", "0");
  await expect(side.nth(0)).toHaveAttribute("data-slide", "0");
  await expect(side.nth(1)).toHaveAttribute("data-slide", "0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.clock.fastForward(16000);
  await expect(main).toHaveAttribute("data-slide", "0");
  await expect(side.nth(0)).toHaveAttribute("data-slide", "0");
  await expect(side.nth(1)).toHaveAttribute("data-slide", "0");
  await page
    .getByRole("button", { name: "Next collection", exact: true })
    .click();
  await expect(main).toHaveAttribute("data-slide", "1");
});
