import type { Metadata } from "next";
import Link from "next/link";
import { PiArrowDown, PiArrowUpRight, PiArrowUp } from "react-icons/pi";
import { SelectedWork } from "@/components/projects/selected-work";
import { FlowScene } from "@/components/flow-scene";
import { thoughtPosts } from "@/data/thoughtsContent";
import { designToCode, hireVsConsultant } from "@/data/featured-insights";
import { email } from "@/data/contactData";
import { BookCall, ContactLinks } from "@/components/contact-links";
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
          <h2>About <em>me</em></h2>
          <p>I help founders figure out what to build next. Then I work with their teams to ship it.</p>
          <p>Based in the US, I work across product design, front-end engineering and AI automation. A typical project starts with a product review and a plan for the next two to six weeks.</p>
          <div className="more-links">
            <Link href="/consulting">Consulting <PiArrowUpRight /></Link>
            <Link href="/about">More about me <PiArrowUpRight /></Link>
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
          <a className="email" href={email.url}>{email.url.slice(7)} <PiArrowUpRight /></a>
          <div className="more-links">
            <BookCall label="Schedule 30 minutes" />
            <ContactLinks compact />
          </div>
        </div>
        <footer className="outro">
          <span>© {new Date().getFullYear()} Christian Wilkins</span>
          <Link href="/terminal">Terminal</Link>
          <a href="#intro">Back to top <PiArrowUp /></a>
        </footer>
      </section>
    </>
  );
}
