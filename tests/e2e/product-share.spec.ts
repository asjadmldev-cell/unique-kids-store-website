import { test, expect } from "@playwright/test";

test("product share dialog copies the selected link, offers social links and closes accessibly", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.assign(window, { copiedProduct: "", rejectCopy: false });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: async (text: string) => {
        const state = window as unknown as { copiedProduct: string; rejectCopy: boolean };
        if (state.rejectCopy) throw new Error("Clipboard denied");
        state.copiedProduct = text;
      },
    } });
  });
  await page.goto("/");
  const cards = page.locator(".collection-grid .product-card");
  const trigger = cards.first().getByRole("button", { name: /^Share / });
  const href = await cards.first().locator(".product-name").getAttribute("href");
  const expectedUrl = new URL(href!, page.url()).href;
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Share with Friends", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Product link" })).toHaveValue(expectedUrl);
  expect(await page.evaluate(() => (window as unknown as { copiedProduct: string }).copiedProduct)).toBe("");
  await expect(dialog.getByRole("button", { name: "Close share dialog" })).toBeFocused();

  for (const [name, domain, parameter] of [
    ["Facebook", "www.facebook.com", "u"],
    ["X", "x.com", "url"],
    ["WhatsApp", "wa.me", "text"],
    ["Telegram", "t.me", "url"],
    ["LinkedIn", "www.linkedin.com", "url"],
  ]) {
    const link = dialog.getByRole("link", { name: `Share on ${name}`, exact: true });
    const url = new URL((await link.getAttribute("href"))!);
    expect(url.hostname).toBe(domain);
    expect(url.searchParams.get(parameter)).toContain(expectedUrl);
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }

  await page.screenshot({ path: `test-results/share-${testInfo.project.name}.png` });
  await dialog.getByRole("button", { name: "Copy link", exact: true }).click();
  await expect(dialog.getByRole("status")).toHaveText("Product link copied!");
  expect(await page.evaluate(() => (window as unknown as { copiedProduct: string }).copiedProduct)).toBe(expectedUrl);
  await dialog.getByRole("button", { name: "Share on Instagram" }).click();
  await expect(dialog.getByRole("status")).toContainText("paste it into your message or story");
  await expect(dialog.getByRole("link", { name: /Open Instagram/ })).toHaveAttribute("href", "https://www.instagram.com/");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");

  const second = cards.nth(1);
  await second.getByRole("button", { name: /^Share / }).click();
  await expect(dialog.getByRole("textbox", { name: "Product link" })).toHaveValue(new URL((await second.locator(".product-name").getAttribute("href"))!, page.url()).href);
  await expect(dialog.getByRole("button", { name: "Copy link", exact: true })).toBeVisible();
  await page.evaluate(() => { (window as unknown as { rejectCopy: boolean }).rejectCopy = true; });
  await dialog.getByRole("button", { name: "Copy link", exact: true }).click();
  await expect(dialog.getByRole("status")).toHaveText("Select and copy the link above to share it.");
  await expect(dialog.getByRole("textbox", { name: "Product link" })).toBeFocused();
  await dialog.getByRole("button", { name: "Close share dialog" }).click();
  await expect(dialog).not.toBeVisible();
  await trigger.click();
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.mouse.click(2, 2);
  await expect(dialog).not.toBeVisible();
  expect(errors).toEqual([]);
});
