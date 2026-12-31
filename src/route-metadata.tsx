import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { siteConfig } from "@/data/siteConfig";

type Pages = Record<string, { title?: unknown; description?: unknown }>;

export function pageInfo(path: string, pages: Pages) {
  const route = path.replace(/\/$/, "") || "/";
  const page = pages[route];
  return {
    title: String(page?.title ?? siteConfig.title),
    description: String(page?.description ?? siteConfig.shortDescription),
    url: siteConfig.url + (route === "/" ? "" : route),
    robots: route === "/terminal" || !page ? "noindex, follow" : "index, follow",
  };
}

export function RouteMetadata({ pages }: { pages: Pages }) {
  const { pathname } = useLocation();
  useEffect(() => {
    const { title, description, url, robots } = pageInfo(pathname, pages);
    document.title = title;
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
    const tags = { description, robots, "og:title": title, "og:url": url, "og:description": description,
      "twitter:title": title, "twitter:description": description };
    for (const [key, value] of Object.entries(tags)) {
      document.querySelector(`meta[name="${key}"],meta[property="${key}"]`)?.setAttribute("content", value);
    }
  }, [pathname, pages]);
  return null;
}
