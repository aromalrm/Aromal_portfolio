// Canonical site URL, used for metadata, the sitemap and structured data.
//
// Set NEXT_PUBLIC_SITE_URL once you have a custom domain. Until then, on
// Vercel this falls back to the project's production URL (a system env var
// Vercel sets at build time), so links in previews and search results work.
function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl().replace(/\/$/, "");
