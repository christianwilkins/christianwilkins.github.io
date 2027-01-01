import { expect, test } from "@playwright/test";
import { openAppearance } from "./appearance";

test("the three finishes share independent mode and motion controls", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Style settings" });
  const html = page.locator("html");
  await openAppearance(page);
  const finishes = dialog.getByRole("group", { name: "Glass finish" });
  await expect(finishes.getByRole("button")).toHaveCount(3);
  await dialog.getByRole("button", { name: "Light" }).click();
  await dialog.getByRole("button", { name: "Still" }).click();
  for (const name of ["Silver", "Prism", "Tide"]) {
    const finish = finishes.getByRole("button", { name });
    await finish.click();
    await expect(finish).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-palette", name.toLowerCase());
    await expect(html).toHaveAttribute("data-motion", "still");
    await expect(html).toHaveClass(/light/);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(html).toHaveAttribute("data-palette", "tide");
  await expect(html).toHaveClass(/light/);
  await openAppearance(page);
  await dialog.getByRole("button", { name: "Reset" }).click();
  await expect(html).toHaveClass(/dark/);
  await expect(html).toHaveAttribute("data-motion", "full");
  await expect(html).toHaveAttribute("data-palette", "prism");
});

test("retired settings fall back safely and still mode does not load the renderer", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("style.palette", "barbie");
    localStorage.setItem("style.nav", "sidebar");
    localStorage.setItem("style.motion", "still");
  });
  await page.goto("/#writing");
  await expect(page.locator("html")).toHaveAttribute("data-palette", "prism");
  await expect(page.locator("html")).not.toHaveAttribute("data-nav");
  await expect(page.locator(".one-page")).toHaveAttribute("data-section", "writing");
  await expect(page.locator(".chapter-body").first()).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => performance.getEntriesByType("resource").some(e => e.name.includes("/ribbon")))).toBe(false);
});

test("3D objects change live, persist independently of finish and reset", async ({ page }) => {
  await page.goto("/");
  const canvas = page.locator(".glass-scene canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true", { timeout: 12000 });
  await openAppearance(page);
  await page.getByRole("button", { name: "Scroll", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Style settings" });
  const shapes = dialog.getByRole("group", { name: "3D object" });
  await expect(shapes.getByRole("button")).toHaveCount(3);
  await dialog.getByRole("button", { name: "Tide" }).click();
  for (const name of ["Halo", "Ribbon", "Knot"]) {
    const button = shapes.getByRole("button", { name });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-shape", name.toLowerCase());
    await expect(page.locator("html")).toHaveAttribute("data-palette", "tide");
    await expect(canvas).toHaveAttribute("data-ready", "true");
  }
  await dialog.getByRole("button", { name: "Still" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-shape", "knot");
  await expect(page.locator("html")).toHaveCSS("scroll-snap-type", "none");
  await expect.poll(() => page.locator(".glass-scene").evaluate(el =>
    getComputedStyle(el, "::before").backgroundImage)).toContain("assets/knot");
  await openAppearance(page);
  await dialog.getByRole("button", { name: "Reset" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-shape", "ribbon");
});

test("the page settles on readable content in both directions", async ({ page, isMobile }) => {
  // Exercise the oversized snap area on a short phone. Both films now fit
  // in one chapter on taller phones, which the project tests cover.
  if (isMobile) await page.setViewportSize({ width: 390, height: 620 });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true", { timeout: 12000 });
  await expect(page.locator("html")).toHaveCSS("scroll-snap-type", "y mandatory");
  const client = await page.context().newCDPSession(page);
  async function gesture(direction: number) {
    if (!isMobile) return page.mouse.wheel(0, direction*110);
    let y = direction > 0 ? 540 : 200;
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 150, y }] });
    for (let n = 0; n < 8; n++) {
      y -= direction*30;
      await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 150, y }] });
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
    }
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }
  await gesture(1);
  const work = page.locator("#work");
  await expect.poll(() => work.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  await expect(work.locator(".chapter-body")).toHaveCSS("opacity", "1");
  if (isMobile) {
    const extra = await work.evaluate(el => el.clientHeight - innerHeight);
    expect(extra).toBeGreaterThan(0);
    await page.evaluate(delta => scrollBy({ top: delta, behavior: "instant" }), extra / 2);
    await expect.poll(() => work.evaluate(el => -el.getBoundingClientRect().top)).toBeGreaterThan(extra / 3);
    await expect(work.locator(".chapter-body")).toHaveCSS("opacity", "1");
    await work.evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  }
  await gesture(-1);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
  await expect(page.locator(".opening-copy")).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
});

test("desktop trackpad momentum settles once without backtracking", async ({ page, isMobile }) => {
  test.skip(isMobile, "Touch uses native scrolling");
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true");
  const samples = await page.evaluateHandle(() => {
    const positions = [scrollY];
    window.addEventListener("scroll", () => positions.push(scrollY));
    return positions;
  });
  await page.mouse.move(500, 350);
  for (const delta of [4, 8, 15, 26, 35, 28, 18, 12, 7, 4, 2, 1]) {
    await page.mouse.wheel(0, delta);
  }
  const work = page.locator("#work");
  await expect.poll(() => work.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  await expect(page.locator("html")).toHaveCSS("scroll-snap-type", "y mandatory");
  const positions = await samples.jsonValue();
  const steps = positions.slice(1).map((y, i) => y - positions[i]);
  expect(steps.length).toBeGreaterThan(10);
  expect(Math.min(...steps)).toBeGreaterThanOrEqual(-1);
  expect(Math.max(...steps)).toBeLessThan(page.viewportSize()!.height * .12);

  // Reverse a second swipe before the camera gets to the next chapter.
  await page.mouse.wheel(0, 450);
  await page.waitForFunction(() => scrollY > innerHeight * 1.12);
  await page.mouse.wheel(0, -200);
  await expect.poll(() => work.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  await expect(page.locator("html")).toHaveCSS("scroll-snap-type", "y mandatory");
});

test("the scene animates and follows scrolling without WebGL", async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    const prototype = HTMLCanvasElement.prototype;
    prototype.getContext = new Proxy(prototype.getContext, {
      apply(target, canvas, args) {
        if (String(args[0]).startsWith("webgl")) return null;
        return Reflect.apply(target, canvas, args);
      },
    });
  });
  await page.goto("/");
  const canvas = page.locator(".glass-scene canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true");
  // Sample the actual artwork, independently of the text and CSS backdrop.
  const sample = () => canvas.evaluate(el => {
    const probe = document.createElement("canvas");
    probe.width = 24;
    probe.height = 16;
    const ctx = probe.getContext("2d")!;
    ctx.drawImage(el as HTMLCanvasElement, 0, 0, 24, 16);
    return ctx.getImageData(0, 0, 24, 16).data.reduce((sum, value) => sum + value, 0);
  });
  const first = await sample();
  expect(first).toBeGreaterThan(0);
  await expect.poll(sample).not.toBe(first);
  await openAppearance(page);
  await page.getByRole("button", { name: "Scroll", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "scroll");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "scroll");
  await expect(canvas).toHaveAttribute("data-ready", "true");
  const paused = await sample();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await sample()).toBe(paused);
  await page.getByRole("link", { name: "Scroll to explore" }).click();
  // On touch the browser animates each chapter as a single scrolling layer.
  await expect(page.locator(isMobile ? "#work" : "#work .chapter-body")).toHaveCSS("opacity", "1");
  await expect(page.locator(isMobile ? "#intro" : "#intro .opening-copy")).toHaveCSS("opacity", "0");
  await expect.poll(sample).not.toBe(paused);
  await openAppearance(page);
  for (const name of ["Halo", "Knot"]) {
    const previous = await sample();
    await page.getByRole("button", { name, exact: true }).click();
    await expect.poll(sample).not.toBe(previous);
    expect(await sample()).toBeGreaterThan(0);
  }
});

test("animated home skips full posters and interior routes until needed", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveAttribute("data-ready", "true");
  const assets = await page.evaluate(() => performance.getEntriesByType("resource").map(e => new URL(e.name).pathname));
  expect(assets.filter(url => /\/(?:interior[-.]|favicon\.ico|(?:prism|halo|knot)(?:-mobile)?\.webp)/.test(url))).toEqual([]);
  await page.getByRole("link", { name: "Scroll to explore" }).click();
  await page.getByRole("link", { name: "All projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/projects$/);
});

test("a blocked rendering worker falls back to a live canvas", async ({ page }) => {
  await page.addInitScript(() => {
    const prototype = HTMLCanvasElement.prototype;
    prototype.getContext = new Proxy(prototype.getContext, {
      apply(target, canvas, args) {
        return String(args[0]).startsWith("webgl") ? null : Reflect.apply(target, canvas, args);
      },
    });
  });
  let blocked = false;
  await page.route(/\/glass\.worker[.-]/, route => {
    blocked = true;
    return route.abort();
  });
  await page.goto("/");
  const canvas = page.locator(".glass-scene canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true");
  expect(blocked).toBe(true);
  await expect(canvas).toHaveAttribute("data-renderer", "canvas");
  expect(await canvas.evaluate(node => (node as HTMLCanvasElement).getContext("2d") !== null)).toBe(true);
});
