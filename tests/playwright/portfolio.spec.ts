import { expect, test } from "@playwright/test";
import { openAppearance } from "./appearance";

test("booking and direct email use Forgepeak throughout the portfolio", async ({ page }) => {
  await page.goto("/");
  const booking = page.getByRole("link", { name: /book a call/i });
  await expect(booking).toHaveAttribute("href", /^https:\/\/calendar\.google\.com\/calendar\/appointments\/schedules\//);
  const url = await booking.getAttribute("href");
  const email = "mailto:christian@forgepeakventures.com";
  await expect(page.getByRole("link", { name: "Email", exact: true })).toHaveAttribute("href", email);

  await page.goto("/contact");
  await expect(page.locator("main a").filter({ hasText: /book a call/i })).toHaveAttribute("href", url!);
  await expect(page.getByRole("link", { name: "christian@forgepeakventures.com" })).toHaveAttribute("href", email);
  await expect(page.locator('a[href*="cal.com/"]')).toHaveCount(0);
});

test("reduced motion keeps the still artwork", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".glass-scene canvas")).toHaveAttribute("data-ready", "false");
  await expect(page.getByRole("button", { name: "Pause background animation" })).toHaveCount(0);
  await expect(page.locator(".outro a")).toHaveCount(1);
  await expect(page.locator(".outro a")).toHaveAttribute("href", "#intro");
});

test("selected projects open directly and their details toggle", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Scroll to explore" }).click();
  await expect(page.locator(".one-page")).toHaveAttribute("data-section", "work");
  await page.getByRole("link", { name: "View Paira project" }).click();
  const stage = page.getByRole("dialog", { name: "Paira" });
  await stage.getByRole("link", { name: "Project details" }).click();
  const project = page.locator("#paira");
  await expect(project.getByRole("link", { name: "App Store" })).toBeVisible();
  await project.locator("summary").press("Enter");
  await expect(project.getByRole("link", { name: "App Store" })).toBeHidden();
  await project.locator("summary").click();
  await expect(project.getByRole("heading", { name: "Highlights" })).toBeVisible();
});

test("appearance settings persist across pages and reset", async ({ page }) => {
  await page.goto("/lab");
  const html = page.locator("html");
  await openAppearance(page);
  const dialog = page.getByRole("dialog", { name: "Style settings" });
  await dialog.getByRole("button", { name: "Still" }).click();
  await dialog.getByRole("button", { name: "Silver" }).click();
  await dialog.getByLabel("Close style settings").click();
  await page.getByRole("link", { name: "Christian Wilkins home" }).click();
  await expect(page.locator(".opening")).toBeVisible();
  await page.reload();
  await expect(html).toHaveAttribute("data-motion", "still");
  await expect(html).toHaveAttribute("data-palette", "silver");
  await expect(page.locator(".glass-scene canvas")).toHaveAttribute("data-ready", "false");
  await openAppearance(page);
  await dialog.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(html).toHaveAttribute("data-palette", "prism");
  await expect(html).toHaveAttribute("data-motion", "full");
});

test("retired terminal URLs return home and no navigation points to them", async ({ page }) => {
  for (const path of ["/terminal", "/terminal/"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new URL("/", page.url()).href);
    await expect(page.locator(".opening")).toBeVisible();
    await expect(page.locator('a[href*="/terminal"]')).toHaveCount(0);
  }
  for (const path of ["/lab", "/projects"]) {
    await page.goto(path);
    await expect(page.getByRole("navigation", { name: "Footer navigation" })).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/terminal/i);
    await expect(page.locator('a[href*="/terminal"]')).toHaveCount(0);
  }
});

test("the portfolio uses native section links and an optional animated scene", async ({ page, isMobile }) => {
  await page.goto("/");
  const home = page.locator(".one-page");
  const scene = home.locator("canvas");
  await expect(home.locator(".chapter")).toHaveCount(5);
  await expect(scene).toHaveAttribute("data-ready", "true", { timeout: 12000 });
  await page.getByRole("button", { name: "Pause background animation" }).click();
  await page.getByRole("button", { name: "Play background animation" }).click();
  for (const label of ["Work", "About", "Writing", "Contact"]) {
    if (isMobile) await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("navigation", { name: isMobile ? "Mobile navigation" : "Main navigation" })
      .getByRole("link", { name: label }).click();
    const id = label.toLowerCase();
    await expect(page).toHaveURL(new RegExp("/#" + id + "$"));
    await expect(home).toHaveAttribute("data-section", id);
    await expect.poll(() => page.locator("#" + id).evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  }
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect(home).toHaveAttribute("data-section", "intro");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(scene).toHaveAttribute("data-ready", "false");
});

test("the compact header keeps booking visible and puts appearance in the menu", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  for (const path of ["/", "/projects"]) {
    await page.goto(path);
    const tools = page.locator(".masthead .tools");
    await expect(tools.locator(".settings-button")).toBeHidden();
    const booking = tools.getByRole("link", { name: "Book a call" });
    const menu = tools.getByRole("button", { name: "Open navigation menu" });
    await expect(booking).toBeInViewport({ ratio: 1 });
    await expect(menu).toBeInViewport({ ratio: 1 });
    const callBox = await booking.boundingBox();
    const menuBox = await menu.boundingBox();
    expect(menuBox!.x - callBox!.x - callBox!.width).toBeGreaterThanOrEqual(8);
    await menu.click();
    await page.getByRole("button", { name: "Open style settings" }).click();
    await expect(page.locator(".menu-panel")).toBeHidden();
    await expect(page.getByRole("dialog", { name: "Style settings" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeVisible();
  }
});
