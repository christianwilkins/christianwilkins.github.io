import { siteConfig } from "@/data/siteConfig";

export interface Project {
  id: string;
  title: string;
  summary: string;
  description: string;
  image: string;
  technologies: string[];
  liveLink?: string;
  demoLink: string;
  appStoreLink?: string;
  githubLink?: string;
  featured: boolean;
  role: string;
  timeline: string;
  highlights: string[];
  impact: string[];
}

export const projects: Project[] = [
  {
    id: "resume-tailor",
    title: "Resume Tailor AI",
    summary: "Tailored résumés based on job descriptions.",
    description: "Built a product that extracts job requirements, generates targeted resume bullets, and keeps edits structured and consistent.",
    image: "/media/work/resume-tailor.webp",
    demoLink: "/projects?project=resume-tailor",
    technologies: ["Next.js", "OpenAI API", "Tailwind CSS"],
    liveLink: "https://resumetailor.ai",
    githubLink: "https://github.com/christianwilkins/resume-tailor",
    featured: true,
    role: "Full-stack developer",
    timeline: "Side project",
    highlights: [
      "Integrated LLM workflows for targeted rewrites.",
      "Built a structured editing experience for resumes.",
      "Added guardrails for tone, length, and clarity.",
    ],
    impact: [
      "Helped users align resumes to job specs.",
      "Reduced manual edits during applications.",
    ],
  },
  {
    id: "rekive",
    title: "ReKive",
    summary: "Political news summaries from multiple perspectives.",
    description: "Aggregated news sources, applied NLP summarization, and surfaced multiple viewpoints in a clean, skimmable UI.",
    image: "/media/work/rekive.webp",
    demoLink: "/projects?project=rekive",
    technologies: ["Python", "NLP", "React"],
    featured: true,
    role: "Full-stack developer",
    timeline: "Ongoing",
    highlights: [
      "Built ingestion pipeline for multi-source news.",
      "Implemented summarization and clustering for topic coverage.",
      "Designed transparency signals around sources.",
    ],
    impact: [
      "Made complex news easier to digest.",
      "Encouraged exposure to multiple viewpoints.",
    ],
  },
  {
    id: "paira",
    title: "Paira",
    summary: "Double dating with paired matches and group chat.",
    description: "Designed backend architecture and messaging features for paired matches, focusing on reliable real-time experiences.",
    image: "/media/work/paira.webp",
    demoLink: "/projects?project=paira",
    technologies: ["React Native", "Firebase", "Node.js"],
    liveLink: "https://www.joinpaira.com/",
    appStoreLink: "https://apps.apple.com/us/app/paira-double-dating/id6757456545",
    featured: true,
    role: "Backend Engineer",
    timeline: "Product prototype",
    highlights: [
      "Designed data models for paired matchmaking.",
      "Built real-time chat flows for group conversations.",
      "Added safeguards for reliable message delivery.",
    ],
    impact: [
      "Enabled fast, reliable messaging between pairs.",
      "Improved match activation with low latency flows.",
    ],
  },
  {
    id: "portfolio",
    title: "Personal portfolio",
    summary: "A portfolio where scrolling moves the camera around three glass sculptures rendered in WebGL.",
    description: "Designed a clean visual system, built modular components, and optimized layout for clarity and responsiveness.",
    image: "/media/work/portfolio.webp",
    demoLink: "/projects?project=portfolio",
    technologies: ["Vite", "React", "Three.js", "Tailwind CSS"],
    liveLink: siteConfig.url,
    githubLink: "https://github.com/christianwilkins/christianwilkins.github.io",
    featured: true,
    role: "Designer and Developer",
    timeline: "Active",
    highlights: [
      "Built a reusable component system.",
      "Iterated on typography, layout, and spacing.",
      "Optimized for responsiveness and performance.",
    ],
    impact: [
      "Showcases projects in a cohesive narrative.",
      "Improves discoverability of work.",
    ],
  },
  {
    id: "recycleme",
    title: "RecycleMe",
    summary: "Computer vision mobile app to identify recyclable materials.",
    description: "Integrated on-device vision models and crafted a camera-first Flutter experience with clear recycling guidance.",
    image: "/media/work/recycleme.webp",
    demoLink: "/projects?project=recycleme",
    technologies: ["Flutter", "TensorFlow Lite", "Dart"],
    liveLink: "https://recycleme.app",
    githubLink: "https://github.com/christianwilkins/recycleme",
    featured: false,
    role: "Mobile Developer",
    timeline: "Prototype",
    highlights: [
      "Integrated lightweight on-device inference.",
      "Designed camera-first UI flows.",
      "Mapped classifications to recycling guidance.",
    ],
    impact: [
      "Simplified recycling decisions for users.",
      "Reduced confusion around material types.",
    ],
  },
  {
    id: "ros2",
    title: "Autonomous car",
    summary: "Autonomous navigation and obstacle avoidance with ROS 2.",
    description: "Implemented navigation behavior, sensor integration, and obstacle avoidance routines, validated in simulation and on hardware.",
    image: "/media/work/ros2.webp",
    demoLink: "/projects?project=ros2",
    technologies: ["ROS 2", "Python", "C++"],
    liveLink: "https://msu.edu",
    githubLink: "https://github.com/christianwilkins/ros2-car",
    featured: false,
    role: "Capstone Team Member",
    timeline: "Senior capstone",
    highlights: [
      "Implemented navigation and obstacle avoidance routines.",
      "Integrated sensors and ROS 2 nodes for autonomy.",
      "Tuned behaviors through simulation testing.",
    ],
    impact: [
      "Achieved stable autonomous navigation.",
      "Demonstrated safe path planning.",
    ],
  },
  {
    id: "jpmorgan",
    title: "JPMorgan Chase",
    summary: "Enterprise developer tooling to streamline engineering workflows and reduce friction.",
    description: "Contributed to internal tools used by engineering teams, focusing on reliability, automation, and a cleaner developer experience.",
    image: "/media/work/jpmorgan.webp",
    demoLink: "/projects?project=jpmorgan",
    technologies: ["Java", "Spring Boot", "React"],
    liveLink: "https://jpmorganchase.com",
    githubLink: "https://github.com/christianwilkins",
    featured: false,
    role: "Software Engineering Intern",
    timeline: "Summer internship",
    highlights: [
      "Built improvements for internal tooling workflows.",
      "Automated repetitive steps in developer setup and delivery.",
      "Worked within enterprise code review and testing practices.",
    ],
    impact: [
      "Reduced day-to-day friction for engineers.",
      "Improved maintainability through cleanup and documentation.",
    ],
  },
  {
    id: "configura",
    title: "Configura",
    summary: "Client focused enhancements to enterprise space planning software.",
    description: "Implemented features for a specific client and refined UI flows across the React front end and C# services.",
    image: "/media/work/configura.webp",
    demoLink: "/projects?project=configura",
    technologies: ["C#", "React", "TypeScript"],
    liveLink: "https://configura.com",
    githubLink: "https://github.com/christianwilkins",
    featured: false,
    role: "Software Engineering Intern",
    timeline: "Summer internship",
    highlights: [
      "Delivered client requested features on a tight timeline.",
      "Bridged front end UI updates with backend logic.",
      "Partnered with QA to validate release readiness.",
    ],
    impact: [
      "Enhanced client workflows with tailored features.",
      "Improved consistency across UI interactions.",
    ],
  },
];
