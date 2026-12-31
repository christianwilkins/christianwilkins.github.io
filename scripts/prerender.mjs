import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { createServer } from "vite";

// Render the same routes and page schemas as the client, without needing a browser.
const vite = await createServer({
  mode: "production",
  cacheDir: "node_modules/.vite-prerender",
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
});
const escape = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
try {
  const { default: App } = await vite.ssrLoadModule("/src/App.tsx");
  const { default: Interior, pages } = await vite.ssrLoadModule("/src/interior.tsx");
  const { pageInfo } = await vite.ssrLoadModule("/src/route-metadata.tsx");
  const { readStyle } = await vite.ssrLoadModule("/src/lib/style-config.ts");
  const attributes = Object.entries(readStyle()).map(([key, value]) => 'data-' + key + '="' + value + '"').join(" ");
  // Social crawlers fetch media without running the app. Keep canonicals on
  // production while linking preview cards to the branch that serves them.
  const origin = new URL(process.env.PREVIEW_ORIGIN || "https://chriswiki.com").origin;
  const social = html => html.replace(/(<meta (?:property="og:|name="twitter:)[^>]*content=")https:\/\/chriswiki\.com/g,
    (_, prefix) => prefix + origin);
  const template = social(await readFile("dist/index.html", "utf8"));
  await writeFile("dist/film.html", social(await readFile("dist/film.html", "utf8")));
  const urls = [];
  for (const path of Object.keys(pages)) {
    const { title, description, url, robots } = pageInfo(path, pages);
    const body = renderToStaticMarkup(createElement(StaticRouter, { location: path }, createElement(App, { Interior })));
    const tags = { description, robots, "og:title": title, "og:url": origin + new URL(url).pathname, "og:description": description,
      "twitter:title": title, "twitter:description": description };
    const html = template
      .replace('<html lang="en">', '<html lang="en" ' + attributes + '>')
      .replace(/<title>.*?<\/title>/, () => '<title>' + escape(title) + '</title>')
      .replace(/<link rel="canonical" [^>]*>/, () => '<link rel="canonical" href="' + escape(url) + '" />')
      .replace(/<meta\s+(?:name|property)="([^"]+)"\s+content="[^"]*"\s*\/>/g,
        (tag, name) => Object.hasOwn(tags, name) ? tag.replace(/content="[^"]*"/, () => 'content="' + escape(tags[name]) + '"') : tag)
      .replace('<div id="root"></div>', () => '<div id="root">' + body + '</div>');
    const file = path === "/" ? "dist/index.html" : "dist" + path + ".html";
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, html);
    if (!robots.startsWith("noindex")) urls.push("  <url><loc>" + escape(url) + "</loc></url>");
  }
  urls.push("  <url><loc>https://chriswiki.com/film</loc></url>");
  await writeFile("dist/sitemap.xml", [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', '',
  ].join("\n"));
  console.log("Rendered", Object.keys(pages).length, "portfolio pages");
} finally {
  await vite.close();
}
