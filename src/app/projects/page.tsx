import type { Metadata } from "next";
import Link from "next/link";
import { SelectedWork } from "@/components/projects/selected-work";
import { ProjectCard } from "@/components/projects/project-card";
import { projects } from "@/data/projectsData";
import { siteConfig } from "@/data/siteConfig";

const projectsDescription =
  "Projects by Christian Wilkins, a software consultant and engineer focused on startups, product design, and practical delivery.";

export const metadata: Metadata = {
  title: "Projects | Christian Wilkins",
  description: projectsDescription,
  keywords: [...siteConfig.keywords, "software consultant projects", "product design portfolio"],
  alternates: {
    canonical: `${siteConfig.url}/projects`,
  },
  openGraph: {
    title: "Projects | Christian Wilkins",
    description: projectsDescription,
    url: `${siteConfig.url}/projects`,
    type: "website",
    images: [
      {
        url: siteConfig.image,
        width: 1200,
        height: 630,
        alt: "Christian Wilkins Projects",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Projects | Christian Wilkins",
    description: projectsDescription,
    images: [siteConfig.image],
  },
};

export default function Projects() {
  const projectSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "CreativeWork",
        name: project.title,
        description: project.summary,
        image: new URL(project.image, siteConfig.url).href,
        url: project.liveLink || siteConfig.url,
        keywords: project.technologies.join(", "),
        creator: {
          "@type": "Person",
          name: siteConfig.name,
          url: siteConfig.url,
        },
      },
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
        name: "Projects",
        item: `${siteConfig.url}/projects`,
      },
    ],
  };

  return (
    <div className="w-full animate-rise-in">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(projectSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <h1 className="ui-label text-3xl sm:text-4xl font-bold mb-5 sm:mb-6 font-heading">Projects</h1>
      <p className="mb-10 text-lg text-muted-foreground">
        Product engineering, mobile apps and developer tools. <Link href="/consulting" className="ui-link">Explore consulting</Link>
      </p>

      <SelectedWork />
      <h2 className="font-heading text-3xl mt-14 mb-5">Project notes</h2>
      <div className="project-index">
        {projects.map((project) => (
          <ProjectCard key={project.title} project={project} />
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-border/70 bg-muted/10 p-5">
        <h2 className="ui-label text-xl font-semibold font-heading">Want the full story?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Browse deeper case studies or see how I structure consulting engagements.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Link href="/case-studies" className="ui-link">
            Case studies
          </Link>
          <Link href="/services" className="ui-link">
            Services
          </Link>
          <Link href="/resources" className="ui-link">
            Resources
          </Link>
          <Link href="/faq" className="ui-link">
            FAQ
          </Link>
        </div>
      </section>
    </div>
  );
}
