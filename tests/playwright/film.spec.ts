import { expect, test } from "@playwright/test";

test("film cover, sharing and native playback", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.goto("/film");
  const film = page.locator("video");
  await expect(page.getByRole("heading", {name: "Portfolio film"})).toBeVisible();
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/media\/portfolio-card.jpg$/);
  await expect(page.locator('meta[property="og:video"]')).toHaveAttribute("content", /\/media\/portfolio.mp4$/);
  await expect(page.locator('meta[name="twitter:player"]')).toHaveAttribute("content", /\/film\?embed=1$/);
  await expect(page.getByRole("link", {name:"Download"})).toHaveAttribute("href","/media/portfolio.mp4");
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", {name:"Copy link"}).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toEqual(new URL("/film", page.url()).href);
  await page.getByRole("button", {name:"Play portfolio film"}).click();
  await expect.poll(() => film.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(.1);
  expect(await film.evaluate((el: HTMLVideoElement) => [el.videoWidth, el.videoHeight, Math.round(el.duration), el.controls])).toEqual([1920,1080,24,true]);
  await film.evaluate((el: HTMLVideoElement) => { el.currentTime = el.duration - .2; });
  await expect(page.getByRole("button", {name:"Play portfolio film"})).toBeVisible();
});

test("copied embed plays without the surrounding page", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.goto("/film");
  await page.getByRole("button",{ name:"Embed", exact:true }).click();
  const code = await page.getByRole("textbox").inputValue();
  await page.getByRole("button",{ name:"Copy embed code" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1">' + code);
  const player = page.frameLocator("iframe");
  await expect(player.locator("header")).toBeHidden();
  await expect(player.getByRole("button", {name:"Play portfolio film"})).toBeVisible();
  const box = await page.locator("iframe").boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(16/9, 2);
  await player.getByRole("button",{name:"Play portfolio film"}).click();
  await expect.poll(() => player.locator("video").evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(.1);
});

test("GIF and silent MP4 embeds link to the full film", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  for (const format of ["gif", "mp4"]) {
    await page.goto("/film");
    await page.getByRole("button", { name: "Embed", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: format === "gif" ? "GIF" : "MP4 loop" }).click();
    await expect(dialog.getByRole("link")).toHaveAttribute("href", new URL("/media/portfolio-loop." + format, page.url()).href);
    const code = await dialog.getByRole("textbox").inputValue();
    await dialog.getByRole("button", { name: "Copy embed code" }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(code);
    const filmUrl = page.url();
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1">' + code);
    const link = page.getByRole("link", { name: /portfolio film/ });
    await expect(link).toHaveAttribute("href", filmUrl);
    if (format === "gif") {
      await expect.poll(() => link.locator("img").evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(512);
    } else {
      const clip = link.locator("video");
      await expect.poll(() => clip.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(.1);
      expect(await clip.evaluate((el: HTMLVideoElement) => el.muted && el.loop && el.playsInline)).toBe(true);
    }
    const box = await link.boundingBox();
    expect(box!.width / box!.height).toBeCloseTo(16/9, 2);
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
    await link.click();
    await expect(page.getByRole("heading", { name: "Portfolio film" })).toBeVisible();
  }
});
