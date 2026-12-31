import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { metadata as HomeMeta } from "@/app/page";
import { RouteMetadata } from "@/route-metadata";
import About, { metadata as AboutMeta } from "@/app/about/page";
import NowPage, { metadata as NowPageMeta } from "@/app/about/now/page";
import UsesPage, { metadata as UsesPageMeta } from "@/app/about/uses/page";
import ConsultingPage, { metadata as ConsultingPageMeta } from "@/app/consulting/page";
import ServicesPage, { metadata as ServicesPageMeta } from "@/app/services/page";
import Projects, { metadata as ProjectsMeta } from "@/app/projects/page";
import Contact, { metadata as ContactMeta } from "@/app/contact/page";
import FaqPage, { metadata as FaqPageMeta } from "@/app/faq/page";
import InsightsPage, { metadata as InsightsPageMeta } from "@/app/insights/page";
import ThoughtsPage, { metadata as ThoughtsPageMeta } from "@/app/thoughts/page";
import ResourcesPage, { metadata as ResourcesPageMeta } from "@/app/resources/page";
import CaseStudiesPage, { metadata as CaseStudiesPageMeta } from "@/app/case-studies/page";
import LabPage, { metadata as LabPageMeta } from "@/app/lab/page";
import LabFaqPage, { metadata as LabFaqPageMeta } from "@/app/lab/faq/page";
import LearningPage, { metadata as LearningPageMeta } from "@/app/lab/learning/page";
import VibeCodersGuidePage, { metadata as VibeCodersGuidePageMeta } from "@/app/lab/learning/vibe-coders-guide/page";
import VibeArcPage, { generateMetadata, generateStaticParams } from "@/app/lab/learning/vibe-coders-guide/[arc]/page";
import TerminalPage, { metadata as TerminalPageMeta } from "@/app/terminal/page";
import { InsightPostPage } from "@/routes/InsightPostPage";
import { ThoughtPostPage } from "@/routes/ThoughtPostPage";
import { CloudflarePendingPage } from "@/routes/CloudflarePendingPage";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { insightPosts } from "@/data/insightsContent";
import { thoughtPosts } from "@/data/thoughtsContent";

export const pages: Record<string, { title?: unknown; description?: unknown }> = {
  "/": HomeMeta,
  "/about": AboutMeta,
  "/about/now": NowPageMeta,
  "/about/uses": UsesPageMeta,
  "/consulting": ConsultingPageMeta,
  "/services": ServicesPageMeta,
  "/projects": ProjectsMeta,
  "/contact": ContactMeta,
  "/faq": FaqPageMeta,
  "/insights": InsightsPageMeta,
  "/thoughts": ThoughtsPageMeta,
  "/resources": ResourcesPageMeta,
  "/case-studies": CaseStudiesPageMeta,
  "/lab": LabPageMeta,
  "/lab/faq": LabFaqPageMeta,
  "/lab/learning": LearningPageMeta,
  "/lab/learning/vibe-coders-guide": VibeCodersGuidePageMeta,
  "/terminal": TerminalPageMeta,
  ...Object.fromEntries(generateStaticParams().map(params => [
    "/lab/learning/vibe-coders-guide/" + params.arc, generateMetadata({ params }),
  ])),
  ...Object.fromEntries(thoughtPosts.map(post => ["/thoughts/" + post.slug, {
    title: post.title + " | Christian Wilkins", description: post.description,
  }])),
  ...Object.fromEntries(insightPosts.map(post => ["/insights/" + post.slug, {
    title: post.title + " | Christian Wilkins", description: post.description,
  }])),
};

function VibeArcRoute() {
  const params = useParams<{ arc: string }>();
  if (!params.arc) return <NotFoundPage />;
  return <VibeArcPage params={{ arc: params.arc }} />;
}

export default function Interior() {
  return (
    <>
      <RouteMetadata pages={pages} />
      <Routes>
        <Route path="/about" element={<About />} />
        <Route path="/about/now" element={<NowPage />} />
        <Route path="/about/uses" element={<UsesPage />} />
        <Route path="/consulting" element={<ConsultingPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/insights/:slug" element={<InsightPostPage />} />
        <Route path="/thoughts" element={<ThoughtsPage />} />
        <Route path="/thoughts/:slug" element={<ThoughtPostPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/case-studies" element={<CaseStudiesPage />} />
        <Route path="/lab" element={<LabPage />} />
        <Route path="/lab/faq" element={<LabFaqPage />} />
        <Route path="/lab/learning" element={<LearningPage />} />
        <Route path="/lab/learning/vibe-coders-guide" element={<VibeCodersGuidePage />} />
        <Route path="/lab/learning/vibe-coders-guide/:arc" element={<VibeArcRoute />} />
        <Route path="/lab/books" element={<CloudflarePendingPage feature="Library" />} />
        <Route path="/lab/supabase-tester/*" element={<CloudflarePendingPage feature="Supabase tester" />} />
        <Route path="/terminal" element={<TerminalPage />} />
        <Route path="/articles" element={<Navigate to="/insights" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
