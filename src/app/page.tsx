import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowDown, PiArrowUpRight, PiArrowUp } from "react-icons/pi";
import { SelectedWork } from "@/components/projects/selected-work";
import { FlowScene } from "@/components/flow-scene";
import { thoughtPosts } from "@/data/thoughtsContent";
import { designToCode, hireVsConsultant } from "@/data/featured-insights";
import { BookCall, ContactLinks, EmailLink } from "@/components/contact-links";
import { siteConfig } from "@/data/siteConfig";

export const metadata: Metadata = {
  title: "Christian Wilkins",
  description: siteConfig.shortDescription,
  keywords: [...siteConfig.keywords, "software consultant portfolio"],
  alternates: {
    canonical: siteConfig.url,
  },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.shortDescription,
    url: siteConfig.url,
    type: "website",
    images: [
      {
        url: siteConfig.image,
        width: 1200,
        height: 630,
        alt: siteConfig.title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.shortDescription,
    images: [siteConfig.image],
  },
};

export default function Home() {
  const homeSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: siteConfig.title,
    description: siteConfig.shortDescription,
    url: siteConfig.url,
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema) }} />
      <FlowScene />
      <section id="intro" className="chapter opening">
        <div className="opening-copy">
          <h1>Christian <em>Wilkins</em></h1>
          <p>Software consultant <i>&amp;</i> product engineer</p>
        </div>
        <a className="scroll-cue" href="#work"><span><PiArrowDown size={20} /></span>Scroll to explore</a>
      </section>
      <section id="work" className="chapter">
        <div className="chapter-body">
          <div className="section-head">
            <h2>Selected <em>work</em></h2>
            <Link href="/projects">All projects <PiArrowUpRight /></Link>
          </div>
          <SelectedWork />
        </div>
      </section>
      <section id="about" className="chapter">
        <div className="chapter-body biography">
          <img src="/assets/christian-wilkins.webp" alt="Christian Wilkins" loading="lazy" decoding="async"
            width="900" height="822" />
          <div>
            <h2>About <em>me</em></h2>
            <p>I help founders figure out what to build next. Then I work with their teams to ship it.</p>
            <p>I’m based in the US. My work ranges from designing interfaces to building the group chat in Paira and an AI editor for résumés.</p>
            <div className="more-links">
              <Link href="/consulting">Consulting <PiArrowUpRight /></Link>
              <Link href="/about">More about me <PiArrowUpRight /></Link>
            </div>
          </div>
        </div>
      </section>
      <section id="writing" className="chapter">
        <div className="chapter-body articles">
          <div className="section-head">
            <h2>Writing</h2>
            <Link href="/insights">All insights <PiArrowUpRight /></Link>
          </div>
          {[
            { post: thoughtPosts[0], type: "Thoughts", route: "thoughts" },
            ...[designToCode, hireVsConsultant].map(post => ({ post, type: "Insights", route: "insights" })),
          ].map(({ post, type, route }) => (
            <Link className="story" key={post.slug} href={`/${route}/${post.slug}`}>
              <small>{type}</small><span>{post.title}</span><PiArrowUpRight />
            </Link>
          ))}
          <div className="more-links"><Link href="/thoughts">Personal notes <PiArrowUpRight /></Link>
            <Link href="/lab">Experiments <PiArrowUpRight /></Link></div>
        </div>
      </section>
      <section id="contact" className="chapter">
        <div className="chapter-body invitation">
          <h2>Let’s <em>talk.</em></h2>
          <EmailLink />
          <div className="more-links">
            <BookCall label="Schedule 30 minutes" />
            <ContactLinks compact />
          </div>
        </div>
        <footer className="outro">
          <span>© {new Date().getFullYear()} Christian Wilkins</span>
          <a href="#intro">Back to top <PiArrowUp /></a>
        </footer>
      </section>
    </>
  );
}
