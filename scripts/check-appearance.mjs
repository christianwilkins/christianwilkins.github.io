// Run after starting Vite, or pass the public branch URL as the first argument.
// Use a visible Chrome window for desktop timing. Run profiles sequentially.
import { chromium, devices } from "playwright";
import { strict as assert } from "node:assert";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const url = process.argv[2] || "http://127.0.0.1:5190/";
const out = process.argv[3] || "test-results/appearance";
const profiles = process.argv.slice(4);
mkdirSync(out, { recursive: true });
const sections = ["intro", "work", "about", "writing", "contact"];
let failures = 0;
for (const profile of profiles.length ? profiles : ["desktop", "mobile", "software"]) {
  writeFileSync(join(out, profile+".jsonl"), "");
  const desktop = profile === "desktop", mobile = profile === "mobile";
  const browser = await chromium.launch({
    channel: "chrome", headless: !desktop,
    args: profile === "software" ? ["--disable-webgl"] : [],
  });
  try {
    const page = await browser.newPage(mobile ? devices["Pixel 7"] :
      { viewport: { width: 937, height: 854 }, deviceScaleFactor: 2 });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => {
      const sample = window.scenario = { times: [], recording: false };
      // Measure actual WebGL scene draws, not empty animation frame callbacks.
      const proto = WebGL2RenderingContext.prototype;
      const clear = proto.clear;
      proto.clear = function (...args) {
        if (sample.recording) sample.times.push(performance.now());
        return clear.apply(this, args);
      };
    });
    await page.goto(url);
    for (const motion of ["full", "scroll", "still"])
    for (const shape of ["ribbon", "halo", "knot"])
    for (const palette of ["prism", "tide", "silver"])
    for (const theme of ["dark", "light"]) {
      errors.length = 0;
      const row = { profile, shape, palette, theme, motion, passed: false };
      try {
        await page.evaluate(({ shape, palette, theme, motion }) => {
          for (const [key, value] of Object.entries({ shape, palette, motion })) localStorage.setItem("style."+key, value);
          localStorage.setItem("theme", theme);
          history.scrollRestoration = "manual";
        }, row);
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForSelector('canvas[data-ready="' + (motion !== "still") + '"]', { state: "attached" });
        await page.waitForSelector('.one-page[data-section="intro"]');
        const actual = await page.evaluate(async () => {
          await document.fonts.ready;
          const root = document.documentElement, canvas = document.querySelector(".glass-scene canvas");
          const poster = getComputedStyle(canvas.parentElement, "::before").backgroundImage;
          if (poster.startsWith("url")) {
            const image = new Image();
            image.src = poster.slice(5,-2);
            await image.decode();
          }
          return { shape: root.dataset.shape, palette: root.dataset.palette, theme: root.classList.contains("dark") ? "dark" : "light",
            motion: root.dataset.motion, renderer: canvas.dataset.renderer || "poster", poster };
        });
        for (const key of ["shape", "palette", "theme", "motion"]) assert.equal(actual[key], row[key]);
        row.renderer = actual.renderer;
        assert.equal(actual.renderer, motion === "still" ? "poster" : profile === "software" ? "canvas" : "webgl2");
        if (motion === "still") assert.ok(actual.poster.includes("/assets/"+(shape === "ribbon" ? "prism" : shape)));
        await page.waitForTimeout(desktop && motion==="full" ? 360 : 70);
        const measure = desktop && motion === "full";
        if (measure) {
          await page.mouse.move(448, 328);
          await page.evaluate(() => { window.scenario.recording = true; });
        }
        for (const id of sections) {
          if (id !== "intro") {
            if (measure) {
              await page.mouse.wheel(0, 600);
            } else {
              await page.locator("#"+id).evaluate(el => el.scrollIntoView({ behavior: "instant", block: "start" }));
            }
          }
          await page.waitForFunction(id => {
            const panel = document.getElementById(id), html = document.documentElement;
            return !html.hasAttribute("data-wheel-flight") && Math.abs(panel.getBoundingClientRect().top)<2 &&
              document.querySelector(".one-page").dataset.section === id &&
              getComputedStyle(panel.querySelector(".chapter-body, .opening-copy")).opacity === "1" &&
              document.body.scrollWidth <= innerWidth+1;
          }, id);
        }
        if (measure) {
          const stamps = await page.evaluate(() => { window.scenario.recording = false; return window.scenario.times; });
          assert.ok(stamps.length > 1);
          const gaps = stamps.slice(1).map((v,i) => v-stamps[i]).sort((a,b) => a-b);
          row.drawsPerSecond = +(1000*gaps.length/(stamps.at(-1)-stamps[0])).toFixed(1);
          row.p95ms = +gaps[Math.floor(gaps.length*.95)].toFixed(1);
          row.over30ms = gaps.filter(gap => gap>30).length;
        }
        assert.deepEqual(errors, []);
        row.passed = true;
      } catch (error) {
        failures++;
        row.error = String(error).slice(0,320);
        await page.screenshot({ path:join(out, [profile,shape,palette,theme,motion].join("-")+".png") }).catch(()=>{});
      }
      console.log(JSON.stringify(row));
      appendFileSync(join(out, profile+".jsonl"), JSON.stringify(row)+"\n");
    }
    await page.close();
  } finally { await browser.close(); }
}
if (failures) process.exitCode = 1;
