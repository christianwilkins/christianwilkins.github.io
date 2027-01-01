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
  const surface = stage.getByRole("button", { name: "Toggle Paira video playback" });
  await expect(stage.getByRole("slider")).toHaveCount(0);
  await expect(stage).not.toContainText(/\d+:\d{2}/);
  await clip.click();
  await expect(clip).toHaveJSProperty("paused", true);
  await surface.press("End");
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
  await stage.getByRole("button", { name: "Toggle ReKive video playback" }).press("Space");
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

test("still previews have no overlays and clicking the art opens the project", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#work");
  await expect(page.getByRole("link", { name: "View ReKive project" })).toBeInViewport();
  await expect(page.locator(".project-art video[src]")).toHaveCount(0);
  await expect(page.locator(".project-art button")).toHaveCount(0);
  await expect(page.locator(".work-track")).not.toContainText(/\d+:\d{2}/);
  const art = await page.locator('[data-project="paira"]').boundingBox();
  await page.mouse.click(art!.x + 45, art!.y + art!.height - 40);
  const stage = page.getByRole("dialog", { name: "Paira" });
  await expect(stage).toBeVisible();
  await expect(stage.locator("video")).toHaveJSProperty("paused", true);
  await stage.locator("video").click();
  await expect(stage.locator("video")).toHaveJSProperty("paused", false);
});

test("every project in the archive has artwork", async ({ page }) => {
  await page.goto("/projects");
  // The interactive grid replaces the static HTML after the route bundle loads.
  await expect(page.locator(".work-card video[src]").first()).toBeAttached();
  await expect(page.locator(".work-card button")).toHaveCount(0);
  await expect(page.locator(".work-track")).not.toContainText(/\d+:\d{2}/);
  const images = page.locator(".work-card .project-art img");
  await expect(images).toHaveCount(8);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((img: HTMLImageElement) => img.decode());
  }
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
});

const projects = ["paira", "rekive", "resume-tailor", "recycleme", "ros2", "configura", "jpmorgan", "portfolio"];

test("all four groups play in place and return to their original cards", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/#work");
  for (const [index, id] of projects.entries()) {
    if (index && index % 2 === 0) await page.getByRole("button", { name: "More projects" }).click();
    const art = page.locator(`[data-project="${id}"]`);
    await expect(art).toBeInViewport({ ratio: .97 });
    await expect(page.locator(".work-pages")).toContainText(`Project group ${Math.floor(index / 2) + 1} of 4`);
    await expect(page.locator(".scene-controls")).toBeHidden();
    const preview = art.locator("video");
    await expect.poll(() => preview.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(.15);
    expect(await page.locator(".work-card video").evaluateAll(nodes =>
      nodes.filter(v => !(v as HTMLVideoElement).paused).length)).toBe(2);
    const video = await preview.elementHandle();
    const before = await preview.evaluate((v: HTMLVideoElement) => v.currentTime);
    await page.locator(".work-card").filter({ has: art }).getByRole("link").click();
    const stage = page.locator(`dialog[data-film="${id}"]`);
    await expect(stage).toBeVisible();
    const player = stage.locator("video");
    const size = await stage.locator(".work-frame").evaluate(el => [el.clientWidth, innerWidth]);
    if (size[1] <= 640) expect(size[0]).toBe(size[1]);
    expect(await player.evaluate((node, original) => node === original, video)).toBe(true);
    await expect.poll(() => player.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(before);
    await expect(player).toHaveAttribute("src", "/media/work/" + id + ".mp4");
    await expect(stage.locator(".work-links a").first()).toHaveAttribute("href", "/projects#" + id);
    expect(await stage.evaluate(d => d.scrollWidth <= innerWidth)).toBe(true);
    await stage.getByRole("button", {name:"Selected work"}).click();
    await expect(stage).toHaveCount(0);
    expect(await preview.evaluate((node, original) => node === original, video)).toBe(true);
    await expect(preview).toHaveJSProperty("paused",false);
  }
});

test("Next moves between groups and direct archive links return to the selected project", async ({ page }) => {
  await page.goto("/?project=rekive#work");
  await page.getByRole("button", { name: "Next Resume Tailor AI" }).click();
  await expect(page.getByRole("dialog", {name:"Resume Tailor AI"})).toBeVisible();
  await page.getByRole("button", {name:"Selected work"}).click();
  await expect(page.locator('[data-project="resume-tailor"]')).toBeInViewport({ratio:.95});
  await page.goto("/projects?project=jpmorgan");
  await page.getByRole("button", {name:"Selected work"}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator('[data-project="jpmorgan"]')).toBeInViewport({ratio:.95});
});

test("swiping across the cards keeps the work chapter in place", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Touch gesture");
  await page.goto("/#work");
  await expect(page.locator('[data-project="paira"] video')).toHaveJSProperty("paused",false);
  const start = await page.evaluate(() => scrollY);
  const session = await page.context().newCDPSession(page);
  for (let i=0;i<=12;i++) await session.send("Input.dispatchTouchEvent", {
    type:i===0?"touchStart":"touchMove", touchPoints:[{x:355-i*23,y:270}],
  });
  await session.send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]});
  await expect(page.locator('[data-project="resume-tailor"] video')).toHaveJSProperty("paused",false);
  await expect(page.locator('[data-project="paira"] video')).toHaveJSProperty("paused",true);
  expect(await page.evaluate(() => scrollY)).toBe(start);
});
