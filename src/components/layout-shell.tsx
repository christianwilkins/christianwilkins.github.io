"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PiList, PiSlidersHorizontal, PiX } from "react-icons/pi";
import { isNavItemActive, primaryNavItems } from "@/data/navigation";
import { StyleSettingsDrawer } from "./style-settings-drawer";
import { BookCall } from "./contact-links";

function Navigation({ close }: { close?: () => void }) {
  const pathname = usePathname();
  if (pathname === "/") {
    return (
      <nav aria-label={close ? "Mobile navigation" : "Main navigation"}>
        {["Work", "About", "Writing", "Contact"].map(label => (
          <a key={label} href={"#" + label.toLowerCase()} onClick={close}>{label}</a>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label={close ? "Mobile navigation" : "Main navigation"}>
      {primaryNavItems.map(item => (
        <Link key={item.id} href={item.href} onClick={close}
          aria-current={isNavItemActive(item, pathname) ? (pathname === item.href ? "page" : "location") : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function Header() {
  const home = usePathname() === "/";
  const appearance = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  return (
    <header className="masthead">
      <a href={home ? "#intro" : "/"} className="monogram" aria-label="Christian Wilkins home">
        <svg viewBox="0 0 77 36" width="65" fill="currentColor" aria-hidden="true">
          <path d="M32 3H20C9 3 1 10 1 20c0 9 6 14 15 14h6l3-8h-8q-7 0-7-6c0-5 4-9 10-9h9z"/>
          <path d="M35 3h8l-4 19L51 3h8l-3 19L67 3h9L57 34h-10l3-17-11 17H28z"/>
        </svg>
      </a>
      <Navigation />
      <div className="tools">
        <StyleSettingsDrawer dialog={appearance} />
        <BookCall />
        <button className="menu-button" aria-label="Open navigation menu" onClick={() => menu.current?.showModal()}>
          <PiList size={24} />
        </button>
      </div>
      <dialog className="menu-panel" ref={menu} onClick={e => { if (e.target === menu.current) close(); }}>
        <button aria-label="Close navigation menu" onClick={close}><PiX size={24} /></button>
        <Navigation close={close} />
        <button className="menu-appearance" aria-label="Open style settings" aria-haspopup="dialog"
          onClick={() => { close(); appearance.current?.showModal(); }}>
          <PiSlidersHorizontal size={20} /> Appearance
        </button>
      </dialog>
    </header>
  );
}

export function LayoutShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const home = pathname === "/";
  const wide = pathname.startsWith("/lab") || pathname === "/projects";
  useEffect(() => {
    if (!window.location.hash && !document.querySelector(".work-stage")) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className={home ? "portfolio one-page" : "portfolio"}>
        <Header />
        <main key={pathname} id="main" className={home ? "home" : wide ? "interior" : "interior layout-content"}>
          {home || wide ? children : <div className="layout-card">{children}</div>}
        </main>
        {!home && <footer className="colophon">
          <p>© {new Date().getFullYear()} Christian J Wilkins</p>
          <nav aria-label="Footer navigation">
            <Link href="/about">About</Link>
            <Link href="/consulting">Consulting</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </footer>}
      </div>
    </>
  );
}
