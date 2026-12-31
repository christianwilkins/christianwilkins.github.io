import { expect, test } from "@playwright/test";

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

test("reduced motion keeps the still artwork and the terminal link", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".glass-scene canvas")).toHaveAttribute("data-ready", "false");
  await expect(page.getByRole("button", { name: "Pause background animation" })).toHaveCount(0);
  await page.getByRole("link", { name: "Terminal", exact: true }).click();
  await expect(page).toHaveURL(/\/terminal$/);
  await expect(page.getByRole("log")).toContainText("help");
  const command = page.getByRole("textbox", { name: "Terminal command" });
  await command.fill("contact");
  await command.press("Enter");
  await expect(page.getByRole("log")).toContainText("calendar.google.com");
  await command.fill("open projects");
  await command.press("Enter");
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("selected projects open directly and their details toggle", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Scroll to explore" }).click();
  await expect(page.locator(".one-page")).toHaveAttribute("data-section", "work");
  await page.locator('a[href="/projects#paira"]').click();
  const project = page.locator("#paira");
  await expect(project.getByRole("link", { name: "App Store" })).toBeVisible();
  await project.locator("summary").press("Enter");
  await expect(project.getByRole("link", { name: "App Store" })).toBeHidden();
  await project.locator("summary").click();
  await expect(project.getByRole("heading", { name: "Highlights" })).toBeVisible();
});

test("terminal and editor share persistent settings and reset", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await page.getByRole("link", { name: "Terminal", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Terminal/ })).toBeAttached();
  const field = page.getByRole("textbox", { name: "Terminal command" });
  await field.fill("style preset tide");
  await field.press("Enter");
  await expect(html).toHaveAttribute("data-palette", "tide");
  await field.fill("style motion still");
  await field.press("Enter");
  await expect(html).toHaveAttribute("data-motion", "still");
  await page.getByRole("button", { name: "Open style settings" }).click();
  const dialog = page.getByRole("dialog", { name: "Style settings" });
  await expect(dialog.getByRole("button", { name: "Still" })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Silver" }).click();
  await dialog.getByLabel("Close style settings").click();
  await field.fill("status");
  await field.press("Enter");
  await expect(page.getByRole("log")).toContainText("Palette: silver");
  await expect(page.getByRole("log")).toContainText("Motion: still");
  await page.getByRole("link", { name: "Christian Wilkins home" }).click();
  await expect(page.locator(".opening")).toBeVisible();
  await page.reload();
  await expect(html).toHaveAttribute("data-motion", "still");
  await expect(html).toHaveAttribute("data-palette", "silver");
  await expect(page.locator(".glass-scene canvas")).toHaveAttribute("data-ready", "false");
  await page.getByRole("button", { name: "Open style settings" }).click();
  await dialog.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(html).toHaveAttribute("data-palette", "prism");
  await expect(html).toHaveAttribute("data-motion", "full");
});

test("command shortcuts, history, clearing and direct terminal route", async ({ page }) => {
  await page.goto("/terminal");
  await page.getByRole("button", { name: /Get in touch/ }).click();
  const log = page.getByRole("log");
  await expect(log.getByRole("link", { name: /Book a call/i })).toHaveAttribute("href", /^https:\/\/calendar.google.com/);
  const command = page.getByRole("textbox", { name: "Terminal command" });
  await command.press("ArrowUp");
  await expect(command).toHaveValue("contact");
  await command.press("ArrowDown");
  await expect(command).toHaveValue("");
  await page.getByRole("button", { name: "Clear terminal" }).click();
  await page.getByRole("button", { name: /Read my writing/ }).click();
  await expect(page).toHaveURL(/\/thoughts$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://chriswiki.com/thoughts");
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
