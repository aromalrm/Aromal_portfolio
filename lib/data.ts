// ─────────────────────────────────────────────────────────────────────────────
// SITE DATA — Edit this file to customize all portfolio content
// ─────────────────────────────────────────────────────────────────────────────

import type { ReactNode } from "react";

// ─── PERSONAL INFO ────────────────────────────────────────────────────────────

export const PERSONAL_INFO = {
  name: "Aromal Ramesh",
  initials: "AR",
  // Short title shown under the name in the hero.
  title: "Engineer",
  // Full role used in search results, share cards and structured data.
  role: "GTM Engineer",
  location: "Bengaluru, Karnataka",
  email: "aaromalrm@gmail.com",
  pronouns: "he/him",

  // Bio shown under the name on the home page
  bio: "GTM engineer building AI workflows, AI automations and GTM tools that turn data into revenue. I also ship fun, experimental projects at the intersection of AI and GTM.",
};

// ─── SOCIAL LINKS (rendered as icon-only buttons) ─────────────────────────────
// id maps to a lucide icon in the components.

export const SOCIAL_LINKS = [
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/aromalrm",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://linkedin.com/in/aromal-ramesh",
  },
  {
    id: "twitter",
    label: "X (Twitter)",
    href: "https://x.com/AromalRm7",
  },
  {
    id: "email",
    label: "Email",
    href: "mailto:aaromalrm@gmail.com",
  },
];

// ─── SPOTIFY ──────────────────────────────────────────────────────────────────
// Fallback track shown before/if the Spotify API is connected.
// See README "Spotify Integration" to wire up your real recently-played track.

export const SPOTIFY_FALLBACK = {
  title: "Apna Time Ayega",
  artist: "Gully Boy",
  url: "https://open.spotify.com/search/Apna%20Time%20Ayega%20Gully%20Boy",
};

// ─── TECH STACK ───────────────────────────────────────────────────────────────
// Not shown on the page: these names feed the search keywords and the
// "knowsAbout" structured data in app/layout.tsx. The icons under
// public/images/tech are kept for when a stack section comes back.

export const TECH_STACK: TechItem[] = [
  { name: "Python", icon: "/images/tech/python.svg" },
  { name: "SQL", icon: "/images/tech/sql-server.svg" },
  { name: "AWS", icon: "/images/tech/aws.svg", iconLight: "/images/tech/aws-light.svg" },
  { name: "Git", icon: "/images/tech/git.svg" },
  { name: "Snowflake", icon: "/images/tech/snowflake.svg" },
  { name: "dbt", icon: "/images/tech/dbt.svg" },
  { name: "Claude", icon: "/images/tech/claude.svg" },
  { name: "GitHub", icon: "/images/tech/github.svg", iconLight: "/images/tech/github-light.svg" },
  { name: "Figma", icon: "/images/tech/figma.svg" },
  { name: "HubSpot", icon: "/images/tech/hubspot.svg" },
  { name: "Clay", icon: "/images/tech/clay.png" },
  { name: "Zapier", icon: "/images/tech/zapier.svg" },
  { name: "Vercel", icon: "/images/tech/vercel.svg", iconLight: "/images/tech/vercel-light.svg" },
  { name: "Supabase", icon: "/images/tech/supabase.svg" },
  { name: "Apollo", icon: "/images/tech/apollo.svg" },
  { name: "Instantly", icon: "/images/tech/instantly.svg" },
  { name: "Smartlead", icon: "/images/tech/smartlead.png" },
  { name: "Grok Bot", icon: "/images/tech/grokbot.svg", iconLight: "/images/tech/grokbot-light.svg" },
  { name: "n8n", icon: "/images/tech/n8n.svg" },
];

// Small icons for project tech badges
const badge = (
  name: string,
  Icon: IconComponent,
  color?: string,
): TechItem => ({
  name,
  Icon,
  color,
});

// ─── PROJECTS ─────────────────────────────────────────────────────────────────
// Shown as a list, in this order.
// icon: the app's own icon under /public/images/projects.
// url: the row opens this in a new tab.
// description: the one-liner shown under the name.
// status: "Live" (green dot) or "Building" (amber dot).

export const PROJECTS: Project[] = [
  {
    id: "evok",
    name: "Evok",
    url: "https://evok-web.vercel.app/",
    description: "AI-ranked email triage: swipe through cards, reply by voice",
    icon: "/images/projects/evok.png",
    status: "Live",
    techStack: [],
  },
  {
    id: "ghosty",
    name: "Ghosty",
    url: "https://ghosty-eight.vercel.app/",
    description: "An AI head of content you talk to",
    icon: "/images/projects/ghosty.png",
    status: "Live",
    techStack: [],
  },
  {
    id: "bookly",
    name: "BookLy",
    url: "https://book-ly-smoky.vercel.app/",
    description: "The big ideas from great books, in minutes",
    icon: "/images/projects/bookly.svg",
    status: "Live",
    techStack: [],
  },
  {
    id: "gymcat",
    name: "GymCat",
    url: "https://gymcat.vercel.app/",
    description: "All in one workout planner",
    icon: "/images/projects/gymcat.png",
    status: "Live",
    techStack: [],
  },
];

// ─── WORK EXPERIENCE ──────────────────────────────────────────────────────────
// Not shown as its own section: the hero bio links the first two companies,
// and the first one is the "worksFor" in the site's structured data.
// Leave `url` unset unless this repo already has a real link for that company.

export const EXPERIENCE: Experience[] = [
  {
    company: "OpenGradient",
    url: "https://www.opengradient.ai",
    logo: "/images/logos/opengradient.png",
    roles: [
      {
        title: "Ambassador",
        period: "November 2025 – January 2026",
      },
    ],
  },
  {
    company: "Kite AI",
    url: "https://gokite.ai",
    logo: "/images/logos/kite-ai.png",
    roles: [
      {
        title: "Ambassador",
        period: "August 2025 – October 2025",
      },
    ],
  },
];

// ─── QUOTE ────────────────────────────────────────────────────────────────────

// Shown under the boxing ring in the footer. Add an author to show a
// "— Name" line after it.
export const QUOTE: { text: string; author?: string } = {
  text: "Less is more.",
};

// ─── TYPES ────────────────────────────────────────────────────────────────────

// Plain callable type (not React.ComponentType) so both react-icons functions
// and lucide-react's ForwardRefExoticComponent structurally match — comparing
// against ComponentType trips on their differing/absent propTypes shapes.
export type IconComponent = (props: {
  size?: number;
  color?: string;
  className?: string;
  strokeWidth?: number;
}) => ReactNode;

export interface TechItem {
  name: string;
  Icon?: IconComponent;
  color?: string; // brand hex; omitted → adapts to the current text color
  generic?: boolean; // true for glyphs standing in for a brand with no icon
  icon?: string; // local SVG brand mark
  iconLight?: string; // dark-ink variant for light mode, when the mark is white
}

export interface Project {
  id: string;
  name: string;
  url?: string;
  description: string;
  icon?: string;
  githubUrl?: string;
  status?: "Live" | "Active" | "Building";
  techStack: TechItem[];
}

export interface ExperienceRole {
  title: string;
  period: string;
}

export interface Experience {
  company: string;
  url?: string;
  /** Square company logo under /public, shown next to the name. */
  logo?: string;
  roles: ExperienceRole[];
}
