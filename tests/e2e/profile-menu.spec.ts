import { test, expect } from "@playwright/test";

test("customer profile menu opens the profile and logs out the real local session", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  const phone = testInfo.project.name === "mobile" ? "9876500192" : "9876500191";
  await page.goto("/");
  await page.getByRole("button", { name: "Login / Signup", exact: true }).click();
  const login = page.getByRole("dialog", { name: "Customer login" });
  await login.getByLabel("Mobile number", { exact: true }).fill(phone);
  await login.getByLabel("Your full name", { exact: true }).fill("Profile Preview");
  const otpResponse = page.waitForResponse(response => response.url().endsWith("/api/customer/otp") && response.request().method() === "POST");
  await login.getByRole("button", { name: "Get OTP", exact: true }).click();
  const sent = await otpResponse;
  if (sent.status() === 429) {
    const response = await sent.json();
    // Repeated local test runs must respect the existing OTP resend cooldown.
    expect(response.retryAfter).toBeLessThanOrEqual(30);
    await page.waitForTimeout((response.retryAfter + 1) * 1000);
    await login.getByRole("button", { name: "Get OTP", exact: true }).click();
  }
  await expect(login.getByLabel("Enter OTP", { exact: true })).toHaveValue(/^\d{6}$/);
  await login.getByRole("button", { name: "Verify & login", exact: true }).click();
  await expect(login.getByRole("heading", { name: "Login successful!", exact: true })).toBeVisible();
  await login.getByRole("link", { name: "Go to my account", exact: true }).click();
  await page.waitForURL("**/account");
  await page.reload();
  const trigger = page.getByRole("button", { name: "Profile menu", exact: true });
  await trigger.click();
  const menu = page.locator("#header-profile-menu");
  await expect(menu).toContainText("Profile Preview");
  await expect(menu).toContainText(`+91${phone}`);
  await expect(menu.getByRole("link", { name: "Profile", exact: true })).toHaveAttribute("href", "/account");
  await expect(menu.getByRole("button", { name: "Logout", exact: true })).toBeVisible();
  await page.screenshot({ path: `test-results/profile-menu-${testInfo.project.name}.png` });
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole("textbox", { name: "Search products", exact: true }).click();
  await expect(menu).toHaveCount(0);
  await trigger.click();
  await menu.getByRole("link", { name: "Profile", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My Profile", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Personal information", exact: true })).toBeVisible();
  await expect(page.locator("main")).toContainText(`+91${phone}`);
  await expect(page.locator("main")).toContainText("Verified");
  await expect(page.locator("main")).toContainText("Not added");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/profile-page-${testInfo.project.name}.png` });

  await page.route("**/api/auth/sign-out", route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "Test failure" }) }));
  await trigger.click();
  await menu.getByRole("button", { name: "Logout", exact: true }).click();
  await expect(menu.getByRole("alert")).toContainText("Could not log out");
  expect((await (await page.request.get("/api/customer/session")).json()).user.name).toBe("Profile Preview");
  await page.unroute("**/api/auth/sign-out");
  await menu.getByRole("button", { name: "Logout", exact: true }).click();
  await expect(page.getByRole("button", { name: "Login / Signup", exact: true })).toBeVisible();
  await page.waitForURL("http://127.0.0.1:3001/");
  expect((await (await page.request.get("/api/customer/session")).json()).user).toBeNull();
  await page.reload();
  await expect(page.getByRole("button", { name: "Login / Signup", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Profile menu", exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
