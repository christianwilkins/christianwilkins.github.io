import type { Metadata } from "next";
import { TerminalConsole } from "@/components/terminal/terminal-console";
import { siteConfig } from "@/data/siteConfig";

export const metadata: Metadata = {
  title: "Terminal | Christian Wilkins",
  description: "Explore Christian Wilkins’ projects, find contact details and customize the site with keyboard commands.",
  alternates: {
    canonical: `${siteConfig.url}/terminal`,
  },
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};

export default function TerminalPage() {
  return (
    <div className="terminal-page">
      <h1 className="sr-only">Terminal</h1>
      <TerminalConsole />
    </div>
  );
}
