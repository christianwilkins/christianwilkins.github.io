export interface ContactLink {
  id: "call" | "email" | "github" | "linkedin" | "twitter";
  label: string;
  url: string;
}

export const booking = {
  id: "call",
  label: "Book a Call",
  url: "https://calendar.google.com/calendar/appointments/schedules/AcZssZ1uWHHDYwrab_pBf9gG2XDuevL4Tiqh5DhW8fp0cF7Mexko_7T_DgVLHz8TaDpuWH5YFGE6qXCp",
} as const;

export const email = {
  id: "email",
  label: "Email",
  url: "mailto:christian@forgepeakventures.com",
} as const;

export const contactLinks: ContactLink[] = [
  booking,
  email,
  {
    id: "github",
    label: "GitHub",
    url: "https://github.com/christianwilkins",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/christian--wilkins/",
  },
  {
    id: "twitter",
    label: "X (Twitter)",
    url: "https://x.com/christian_wilki",
  },
];
