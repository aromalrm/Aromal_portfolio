import type { Metadata, Viewport } from "next";
import { Caveat, Inter } from "next/font/google";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { EXPERIENCE, PERSONAL_INFO, SOCIAL_LINKS, TECH_STACK } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Handwritten accent word in the hero headline.
const caveat = Caveat({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-hand",
  display: "swap",
});

const siteUrl = SITE_URL;

const DESCRIPTION =
  "Aromal Ramesh is a GTM Engineer in Bengaluru, India, building AI workflows, voice agents and data pipelines that turn data into revenue. Python, SQL, dbt, Snowflake, Clay, HubSpot, Apollo, n8n and Claude.";
const SHORT_DESCRIPTION =
  "GTM Engineer building AI workflows, voice agents and data pipelines. Based in Bengaluru, India.";

// Structured data so search engines can show a richer result for the name.
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: PERSONAL_INFO.name,
  url: siteUrl,
  image: `${siteUrl}/images/profile.jpg`,
  jobTitle: PERSONAL_INFO.role,
  ...(EXPERIENCE[0] && {
    worksFor: { "@type": "Organization", name: EXPERIENCE[0].company },
  }),
  address: {
    "@type": "PostalAddress",
    addressLocality: "Bengaluru",
    addressRegion: "Karnataka",
    addressCountry: "IN",
  },
  knowsAbout: TECH_STACK.map((tech) => tech.name),
  sameAs: SOCIAL_LINKS.filter((link) => link.href.startsWith("http")).map(
    (link) => link.href,
  ),
};

export const metadata: Metadata = {
  title: {
    default: "Aromal Ramesh",
    template: "%s | Aromal Ramesh",
  },
  description: DESCRIPTION,
  keywords: [
    "Aromal Ramesh",
    "GTM Engineer",
    "Applied AI Engineer",
    "AI Automation",
    "Voice Agents",
    "LLM Workflows",
    "Lead Enrichment",
    "GTM Engineer Bengaluru",
    "Portfolio",
    ...TECH_STACK.map((tech) => tech.name),
  ],
  authors: [{ name: PERSONAL_INFO.name, url: siteUrl }],
  creator: PERSONAL_INFO.name,
  metadataBase: new URL(siteUrl),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    title: `${PERSONAL_INFO.name} | ${PERSONAL_INFO.role}`,
    description: SHORT_DESCRIPTION,
    siteName: "Aromal Ramesh",
    // Image comes from app/opengraph-image.tsx
  },
  twitter: {
    card: "summary_large_image",
    title: `${PERSONAL_INFO.name} | ${PERSONAL_INFO.role}`,
    description: SHORT_DESCRIPTION,
    // Image comes from app/twitter-image.tsx
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "technology",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${caveat.variable} font-sans antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
