import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { contactLinks } from "@/data/contactData";
import { siteConfig } from "@/data/siteConfig";

const aboutDescription =
  "Christian Wilkins is a software consultant and engineer focused on startups, product design systems, and AI workflow automation.";

export const metadata: Metadata = {
  title: "About | Christian Wilkins",
  description: aboutDescription,
  keywords: [...siteConfig.keywords, "about Christian Wilkins", "software consultant bio"],
  alternates: {
    canonical: `${siteConfig.url}/about`,
  },
  openGraph: {
    title: "About Christian Wilkins",
    description: aboutDescription,
    url: `${siteConfig.url}/about`,
    type: "profile",
    images: [
      {
        url: siteConfig.image,
        width: 1200,
        height: 630,
        alt: "Christian Wilkins",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About Christian Wilkins",
    description: aboutDescription,
    images: [siteConfig.image],
  },
};

export default function About() {
  const aboutSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About Christian Wilkins",
    description: aboutDescription,
    url: `${siteConfig.url}/about`,
    mainEntity: {
      "@type": "Person",
      name: siteConfig.name,
      url: siteConfig.url,
      jobTitle: "Software consultant and engineer",
      sameAs: contactLinks
        .filter((link) => ["github", "linkedin", "twitter"].includes(link.id))
        .map((link) => link.url),
    },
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
        name: "About",
        item: `${siteConfig.url}/about`,
      },
    ],
  };

  return (
    <div className="animate-rise-in">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <h1 className="ui-label text-3xl sm:text-4xl font-bold mb-5 sm:mb-6 font-heading">About</h1>
      <p className="mb-4 text-base sm:text-lg leading-relaxed">
        I’m a software consultant and product engineer based in the United States. I’m a US citizen. I work with
        founders and startup teams on product design, front-end engineering and AI workflow automation.
      </p>
      <p className="mb-4 text-base sm:text-lg leading-relaxed">
        I review the product with the team, help plan the next two to six weeks of development,
        and work alongside engineers on the design system and the code.
      </p>
      <nav className="flex flex-wrap gap-5 mt-6" aria-label="More about me">
        <a href="/film" className="ui-link">Watch portfolio film</a>
        <Link href="/about/now" className="ui-link">Current focus</Link>
        <Link href="/about/uses" className="ui-link">Tools I use</Link>
        <Link href="/projects" className="ui-link">Projects</Link>
      </nav>
      <div className="mt-6">
        <Button asChild size="lg">
          <Link href="/contact" className="ui-label">
            Start a project
          </Link>
        </Button>
      </div>
    </div>
  );
}
