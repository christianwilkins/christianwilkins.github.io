import { PiArrowUpRight, PiCalendarBlank, PiEnvelopeSimple, PiGithubLogo, PiLinkedinLogo, PiXLogo } from "react-icons/pi";
import { booking, email, contactLinks, type ContactLink } from "@/data/contactData";
import { trackEvent } from "@/lib/analytics";

const icons = {
  call: PiCalendarBlank,
  email: PiEnvelopeSimple,
  github: PiGithubLogo,
  linkedin: PiLinkedinLogo,
  twitter: PiXLogo,
};

const events = {
  call: "book_call",
  email: "email_contact",
  github: "contact_github",
  linkedin: "contact_linkedin",
  twitter: "contact_twitter",
};

function linkProps(link: ContactLink) {
  return {
    href: link.url,
    target: link.id === "email" ? undefined : "_blank",
    rel: "noopener noreferrer",
    onClick: () => trackEvent(events[link.id], { label: link.label, href: link.url }),
  };
}

export function EmailLink() {
  return <a className="email" {...linkProps(email)}>{email.url.slice(7)} <PiArrowUpRight /></a>;
}

export function BookCall({ label = "Book a call" }: { label?: string }) {
  return <a {...linkProps(booking)} className="action">{label} <PiArrowUpRight size={18} /></a>;
}

export function ContactLinks({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "socials" : "contact-list"}>
      {contactLinks.map(link => {
        if (compact && !["github", "linkedin"].includes(link.id)) return null;
        const Icon = icons[link.id];
        const label = link.id === "email" ? link.url.slice(7) : link.label;
        return (
          <a key={link.id} {...linkProps(link)} title={label} aria-label={compact ? link.label : undefined}>
            <Icon size={24} />
            {!compact && <>
              <span>{label}</span>
              {link.id === "call" && <small>30 min · Google Meet</small>}
              <PiArrowUpRight size={20} />
            </>}
          </a>
        );
      })}
    </div>
  );
}
