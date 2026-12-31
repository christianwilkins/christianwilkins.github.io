import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowUpRight, PiBooks, PiGraduationCap, PiChats, PiDatabase, PiTerminalWindow, PiCloud, PiForkKnife, PiBarbell } from "react-icons/pi";
import { siteConfig } from "@/data/siteConfig";

const labDescription = "Fun Stuff by Christian Wilkins with practical tools for product design, UI systems, and workflow testing.";

const experiments = [
  { title: "Terminal", description: "Explore this site and change its style from a terminal.", href: "/terminal", Icon: PiTerminalWindow },
  { title: "Learning Hub", description: "Lessons in UI systems, state and interaction design.", href: "/lab/learning", Icon: PiGraduationCap },
  { title: "Recipes", description: "Scale recipes, check nutrition and share a grocery list.", href: "https://recipes.chriswiki.com/", Icon: PiForkKnife },
  { title: "Exercise", description: "An alternating full-body workout with exercise swaps.", href: "https://exercise.chriswiki.com/", Icon: PiBarbell },
  { title: "FAQ", description: "Ask about my work in an interactive chat.", href: "/lab/faq", Icon: PiChats },
  { title: "EasyClaw", description: "A pilot for managed OpenClaw hosting.", href: "https://easyclaw.chriswiki.com", Icon: PiCloud },
  { title: "The Library", description: "A private reader for PDFs and EPUBs.", href: "/lab/books", Icon: PiBooks, paused: true },
  { title: "Supabase Tester", description: "Review database tables and permissions.", href: "/lab/supabase-tester", Icon: PiDatabase, paused: true },
];

const pastPortfolios = [
  {
    year: "2023",
    title: "Portfolio v1",
    href: "/legacy/2023/",
  },
  {
    year: "2024",
    title: "Portfolio v2",
    href: "/legacy/2024/",
  },
  {
    year: "2025",
    title: "Portfolio 2025",
    href: "/legacy/2025/",
  },
] as const;

export const metadata: Metadata = {
  title: "Fun Stuff | Christian Wilkins",
  description: labDescription,
  keywords: [...siteConfig.keywords, "product design experiments", "ui systems lab"],
  alternates: {
    canonical: `${siteConfig.url}/lab`,
  },
  openGraph: {
    title: "Fun Stuff | Christian Wilkins",
    description: labDescription,
    url: `${siteConfig.url}/lab`,
    type: "website",
    images: [
      {
        url: siteConfig.image,
        width: 1200,
        height: 630,
        alt: "Christian Wilkins Fun Stuff",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fun Stuff | Christian Wilkins",
    description: labDescription,
    images: [siteConfig.image],
  },
};

export default function LabPage() {
  const labSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Fun Stuff",
    description: labDescription,
    url: `${siteConfig.url}/lab`,
    about: {
      "@type": "Person",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    hasPart: experiments.map(({ title, description, href }) => ({
      "@type": "CreativeWork",
      name: title,
      description,
      url: new URL(href, siteConfig.url).href,
    })),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteConfig.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Fun Stuff",
        item: `${siteConfig.url}/lab`,
      },
    ],
  };

  return (
    <div className="space-y-12 animate-rise-in">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(labSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <header className="space-y-4">
        <h1 className="ui-label font-heading">Fun Stuff</h1>
        <p className="text-lg text-muted-foreground">Tools, experiments and things I’ve built for myself.</p>
      </header>

      <div className="experiment-list">
        {experiments.map(({ title, description, href, Icon, paused }) => (
          <Link key={href} href={href} target={href.startsWith("https:") ? "_blank" : undefined} rel="noreferrer">
            <Icon size={32} />
            <div>
              <h2>{title}{paused && <small>Paused</small>}</h2>
              <p>{description}</p>
            </div>
            <PiArrowUpRight size={22} />
          </Link>
        ))}
      </div>

      <section className="rounded-2xl border border-border/70 bg-muted/10 p-5">
        <h2 className="ui-label text-xl font-semibold font-heading">Past portfolios</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Archived portfolio versions from earlier years.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {pastPortfolios.map((portfolio) => (
            <a
              key={portfolio.href}
              href={portfolio.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-border/70 bg-background/70 p-4 transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <p className="text-xs text-muted-foreground">{portfolio.year}</p>
              <p className="mt-1 text-base font-semibold">{portfolio.title}</p>
            </a>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Imagine Software is live at{" "}
          <a href="https://www.imagine-software.org/" target="_blank" rel="noreferrer" className="ui-link">
            imagine-software.org
          </a>
          .
        </p>
      </section>
    </div>
  );
}
