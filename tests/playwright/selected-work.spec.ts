import { expect, test } from "@playwright/test";

test("a project opens on demand, plays and returns to the same chapter", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => {
    if (/\/media\/work\/.*\.mp4/.test(request.url())) requests.push(request.url());
  });
  await page.goto("/#work");
  const card = page.getByRole("link", { name: "View Paira project" });
  await expect(card).toBeInViewport();
  await expect(page.getByRole("link", { name: "View ReKive project" })).toBeInViewport({ ratio: .99 });
  expect(requests).toHaveLength(0);
  await card.click();
  const stage = page.locator("dialog.work-stage");
  await expect(stage).toHaveAccessibleName("Paira");
  await expect(page).toHaveURL(/\?project=paira#work/);
  const clip = stage.locator("video");
  await expect.poll(() => clip.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(.1);
  expect(requests.every(url => url.endsWith("/paira.mp4"))).toBe(true);
  const expand = stage.getByRole("button", { name: "Toggle fullscreen video" });
  await expand.click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement || !!document.querySelector(".work-stage[data-expanded]"))).toBe(true);
  await expand.click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement || !!document.querySelector(".work-stage[data-expanded]"))).toBe(false);
  await stage.getByRole("button", { name: "Pause Paira video" }).click();
  await expect(clip).toHaveJSProperty("paused", true);
  await stage.getByRole("slider").press("End");
  await expect.poll(() => clip.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(14);
  await stage.getByRole("button", { name: /Next ReKive/ }).click();
  await expect(stage).toHaveAccessibleName("ReKive");
  await expect(clip).toHaveAttribute("src", "/media/work/rekive.mp4");
  await expect.poll(() => clip.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(.1);
  await stage.getByRole("button", { name: "Selected work" }).click();
  await expect(stage).toHaveCount(0);
  await expect(page).toHaveURL(/\/#work$/);
  await expect(card).toBeInViewport();
  await page.locator("#about").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator(".one-page")).toHaveAttribute("data-section", "about");
});

test("a direct project link respects reduced motion and supports Escape", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?project=rekive#work");
  const stage = page.getByRole("dialog", { name: "ReKive" });
  await expect(stage).toBeVisible();
  await expect(stage.locator("video")).toHaveJSProperty("paused", true);
  await stage.getByRole("button", { name: "Play ReKive video" }).click();
  await expect(stage.locator("video")).toHaveJSProperty("paused", false);
  await page.keyboard.press("Escape");
  await expect(stage).toBeHidden();
  await expect(page).toHaveURL(/\/#work$/);
  await expect(page.locator("#work")).toBeInViewport();
});

test("the projects archive also supports the viewer and browser Back", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("link", { name: "View ReKive project" }).click();
  await expect(page.getByRole("dialog", { name: "ReKive" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator(".work-stage")).toHaveCount(0);
});
