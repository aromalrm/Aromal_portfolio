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
  phone: "+91 97478 87161",
  pronouns: "he/him",

  // Bio shown under the name on the home page
  bio: "GTM engineer building AI workflows, voice agents and data pipelines that turn data into revenue. I also ship fun, experimental projects at the intersection of AI and data.",

  // Longer bio for the About page
  longBio:
    "GTM engineer building systems that turn data into revenue. I design LLM-powered workflows, voice agents, and data pipelines that automate outreach, enrich leads, and surface the signals sales and marketing teams act on. With a data engineering background (SQL, Python, dbt, Airflow, Snowflake), I ship end-to-end: from messy data to dashboards to production AI automations.",

  availableForWork: true,

  // Booking link for the "Schedule a call" option in Contact (e.g. a Cal.com
  // or Calendly URL). Leave empty to hide that option.
  calendarUrl: "",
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
// Local SVG brand marks, in display order. Monochrome marks use the brand
// color, or white when the official mark is near-black on the dark pills.

export const TECH_STACK: TechItem[] = [
  { name: "Python", icon: "/images/tech/python.svg" },
  { name: "SQL", icon: "/images/tech/sql-server.svg" },
  { name: "PostgreSQL", icon: "/images/tech/postgresql.svg" },
  { name: "Power BI", icon: "/images/tech/power-bi.svg" },
  { name: "AWS", icon: "/images/tech/aws.svg", iconLight: "/images/tech/aws-light.svg" },
  { name: "Git", icon: "/images/tech/git.svg" },
  { name: "FastAPI", icon: "/images/tech/fastapi.svg" },
  { name: "Snowflake", icon: "/images/tech/snowflake.svg" },
  { name: "dbt", icon: "/images/tech/dbt.svg" },
  { name: "Airflow", icon: "/images/tech/apache-airflow.svg" },
  { name: "PySpark", icon: "/images/tech/pyspark.svg" },
  { name: "Kafka", icon: "/images/tech/kafka.svg", iconLight: "/images/tech/kafka-light.svg" },
  { name: "OpenAI", icon: "/images/tech/openai.svg", iconLight: "/images/tech/openai-light.svg" },
  { name: "Claude", icon: "/images/tech/claude.svg" },
  { name: "Docker", icon: "/images/tech/docker.svg" },
  { name: "GitHub", icon: "/images/tech/github.svg", iconLight: "/images/tech/github-light.svg" },
  { name: "Figma", icon: "/images/tech/figma.svg" },
  { name: "HubSpot", icon: "/images/tech/hubspot.svg" },
  { name: "Clay", icon: "/images/tech/clay.svg", iconLight: "/images/tech/clay-light.svg" },
  { name: "Zapier", icon: "/images/tech/zapier.svg" },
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
// Home grid, in order: top-left, top-right, bottom-left, bottom-right.
// video + poster: a short muted screen recording that loops in the card
//   (public/videos). image is used when there is no video.
// image: /images/... shown in one shared 16:9 frame (cover, centered).
// url: the card title and arrow open this in a new tab.

export const PROJECTS: Project[] = [
  {
    id: "bootie",
    name: "Bootie",
    url: "https://bootie-ruby.vercel.app/",
    description: "A ball to throw while your agent thinks",
    video: "/videos/bootie.mp4",
    poster: "/videos/bootie-poster.webp",
    techStack: [],
  },
  {
    id: "emergy",
    name: "Emergy",
    url: "https://emergy.vercel.app/",
    description: "A free emergency card, in one scan",
    video: "/videos/emergy.mp4",
    poster: "/videos/emergy-poster.webp",
    techStack: [],
  },
  {
    id: "bookly",
    name: "BookLy",
    url: "https://book-ly-smoky.vercel.app/",
    description: "The big ideas from great books, in minutes",
    video: "/videos/bookly.mp4",
    poster: "/videos/bookly-poster.webp",
    techStack: [],
  },
  {
    id: "gymcat",
    name: "GymCat",
    url: "https://gymcat.vercel.app/",
    description: "All in one workout planner",
    video: "/videos/gymcat.mp4",
    poster: "/videos/gymcat-poster.webp",
    techStack: [],
  },
];

// ─── WORK EXPERIENCE ──────────────────────────────────────────────────────────
// Shown between Selected Projects and the bookshelf.
// Leave `url` unset unless this repo already has a real link for that company.

export const EXPERIENCE: Experience[] = [
  {
    company: "OpenGradient",
    url: "https://www.opengradient.ai",
    logo: "/images/logos/opengradient.png",
    roles: [
      {
        title: "Marketing Intern · Freelance",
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
        title: "Marketing Intern · Freelance",
        period: "August 2025 – October 2025",
      },
    ],
  },
];

// ─── QUOTE ────────────────────────────────────────────────────────────────────

export const QUOTE = {
  text: "Bravery is not having no fear — it's having fear and still doing it anyway.",
  author: "Chris Williamson",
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
  video?: string;
  poster?: string;
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  gradient?: string;
  githubUrl?: string;
  status?: "Active" | "Building";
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
