import { expect, test } from "@playwright/test";

test("visible previews keep the same playing video through the project transition", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => {
    if (/\/media\/work\/.*\.mp4/.test(request.url())) requests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true");
  expect(requests).toHaveLength(0);
  await page.goto("/#work");
  const card = page.getByRole("link", { name: "View Paira project" });
  await expect(card).toBeInViewport();
  await expect(page.getByRole("link", { name: "View ReKive project" })).toBeInViewport({ ratio: .99 });
  const paira = page.locator('[data-project="paira"] video');
  const rekive = page.locator('[data-project="rekive"] video');
  for (const preview of [paira, rekive]) {
    await expect.poll(() => preview.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(.2);
    expect(await preview.evaluate((v: HTMLVideoElement) => v.muted && v.defaultMuted && v.playsInline && v.loop)).toBe(true);
  }
  const original = await paira.elementHandle();
  const before = await paira.evaluate((el: HTMLVideoElement) => el.currentTime);
  await card.click();
  const stage = page.locator("dialog.work-stage");
  await expect(stage).toHaveAccessibleName("Paira");
  await expect(page).toHaveURL(/\?project=paira#work/);
  const clip = stage.locator("video");
  await expect.poll(() => clip.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(.1);
  expect(await clip.evaluate((v, original) => v === original, original)).toBe(true);
  expect(await clip.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(before);
  await expect(rekive).toHaveJSProperty("paused", true);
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
  await expect(paira).toHaveJSProperty("paused", true);
  const returning = await clip.elementHandle();
  await stage.getByRole("button", { name: "Selected work" }).click();
  await expect(stage).toHaveCount(0);
  await expect(page).toHaveURL(/\/#work$/);
  await expect(card).toBeInViewport();
  expect(await rekive.evaluate((v, original) => v === original, returning)).toBe(true);
  await expect(rekive).toHaveJSProperty("paused", false);
  await page.locator("#about").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator(".one-page")).toHaveAttribute("data-section", "about");
  for (const preview of [paira, rekive]) await expect(preview).toHaveJSProperty("paused", true);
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

test("still previews wait for a gesture and can be paused independently", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#work");
  await expect(page.getByRole("link", { name: "View ReKive project" })).toBeInViewport();
  await expect(page.locator(".project-art video[src]")).toHaveCount(0);
  await page.getByRole("button", { name: "Play Paira preview" }).click();
  await expect(page.locator('[data-project="paira"] video')).toHaveJSProperty("paused", false);
  await expect(page.locator('[data-project="rekive"] video')).toHaveJSProperty("paused", true);
  await page.getByRole("button", { name: "Pause Paira preview" }).click();
  await expect(page.locator('[data-project="paira"] video')).toHaveJSProperty("paused", true);
  await expect(page.locator(".work-stage")).toHaveCount(0);
});

test("every project in the archive has artwork", async ({ page }) => {
  await page.goto("/projects");
  const images = page.locator(".project-entry summary img");
  await expect(images).toHaveCount(8);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((img: HTMLImageElement) => img.decode());
  }
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
});
