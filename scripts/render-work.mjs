// Render the six silent 3D stories offline with Chrome and ffmpeg.
// node scripts/render-work.mjs [project-id ...]
import { chromium } from "playwright";
import { build } from "esbuild";
import { once } from "node:events";
import { readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
const ids = ["resume-tailor", "recycleme", "ros2", "configura", "jpmorgan", "portfolio"];
const requested = process.argv.slice(2);
const bundle = await build({ entryPoints: ["scripts/work-scenes.mjs"], bundle: true, write: false });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  for (const id of ids.filter((id) => !requested.length || requested.includes(id))) {
    const page = await browser.newPage();
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const font = readFileSync("node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2");
    await page.evaluate(async (src) => {
      const face = new FontFace("Geist", src, { weight: "100 900" });
      document.fonts.add(await face.load());
    }, "url(data:font/woff2;base64," + font.toString("base64") + ")");
    await page.evaluate((id) => {
      window.frame = window.prepare(id);
    }, id);
    const base = "public/media/work/" + id;
    const frames = 240;
    const ff = spawn(
      "ffmpeg",
      [
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        "30",
        "-i",
        "-",
        "-vf",
        "scale=out_color_matrix=bt709",
        "-c:v",
        "libx264",
        "-crf",
        id === "portfolio" ? "23" : "20",
        "-maxrate",
        "3100k",
        "-bufsize",
        "4200k",
        "-preset",
        "slow",
        "-g",
        "60",
        "-pix_fmt",
        "yuv420p",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-movflags",
        "+faststart",
        base + ".mp4",
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    const exit = once(ff, "close");
    for (let i = 0; i < frames; i++) {
      const jpeg = await page.evaluate(
        (t) => window.frame(t).toDataURL("image/jpeg", 0.96).split(",")[1],
        i / frames,
      );
      if (i === 0)
        writeFileSync(
          base + ".webp",
          Buffer.from(
            await page.evaluate(() => window.frame(0).toDataURL("image/webp", 0.91).split(",")[1]),
            "base64",
          ),
        );
      if (!ff.stdin.write(Buffer.from(jpeg, "base64"))) await once(ff.stdin, "drain");
      if (i % 60 === 0) console.log(id, i);
    }
    ff.stdin.end();
    if ((await exit)[0] !== 0) throw new Error("Encoding failed for " + id);
    await page.close();
  }
} finally {
  await browser.close();
}
