import { lazy, Suspense, type ComponentType } from "react";
import { useLocation } from "react-router-dom";
import { RouteMetadata } from "@/route-metadata";
import { LayoutShell } from "@/components/layout-shell";
import { AnalyticsScripts } from "@/components/analytics-scripts";
import Home, { metadata as HomeMeta } from "@/app/page";
import { siteConfig } from "@/data/siteConfig";
import { contactLinks } from "@/data/contactData";

const homePages = { "/": HomeMeta };
const LazyInterior = lazy(() => import("./interior"));
const FiltersStudio = lazy(() => import("@/components/filters/filters-studio").then(m => ({ default: m.FiltersStudio })));

const FILTERS_HOSTS = new Set(["filters.chriswiki.com", "www.filters.chriswiki.com"]);

function RootStructuredData() {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteConfig.name,
      alternateName: ["Christian Wilkins Portfolio", siteConfig.url],
      url: siteConfig.url,
    },
    {
      "@context": "https://schema.org",
      "@type": "Person",
      name: siteConfig.name,
      url: siteConfig.url,
      jobTitle: "Software consultant and engineer",
      description: siteConfig.description,
      knowsAbout: [...siteConfig.keywords],
      sameAs: contactLinks
        .filter((link) => ["github", "linkedin", "twitter"].includes(link.id))
        .map((link) => link.url),
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

// The prerenderer supplies the synchronous component for static HTML.
export default function App({ Interior = LazyInterior }: { Interior?: ComponentType }) {
  const { pathname } = useLocation();
  if (typeof window !== "undefined" && FILTERS_HOSTS.has(window.location.hostname.toLowerCase())) {
    const embedded = new URLSearchParams(window.location.search).get("embed") === "1";
    return <Suspense fallback={<p role="status">Loading studio…</p>}><FiltersStudio embedded={embedded} /></Suspense>;
  }

  return (
    <>
      <RootStructuredData />
      <LayoutShell>
        {pathname === "/" ? (
          <><RouteMetadata pages={homePages} /><Home /></>
        ) : (
          <Suspense fallback={<p role="status">Loading…</p>}><Interior /></Suspense>
        )}
      </LayoutShell>
      {typeof window !== "undefined" && <AnalyticsScripts />}
    </>
  );
}
