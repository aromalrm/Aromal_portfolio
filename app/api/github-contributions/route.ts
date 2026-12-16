import { NextResponse } from "next/server";

// ─────────────────────────────────────────────────────────────────────────────
// GitHub contribution calendar for the last year.
//
// With GITHUB_TOKEN set (a fine-grained token with no extra permissions is
// enough — it only reads public profile data) this uses GitHub's GraphQL API,
// which is stable. Without it, it falls back to parsing the public
// contributions page, which can break if GitHub changes its markup.
// ─────────────────────────────────────────────────────────────────────────────

const GITHUB_USERNAME = "aromalrm";

// Refresh from GitHub every 15 minutes. The route itself runs on each request
// (so a failure is never cached as the response); the GitHub fetches below are
// cached for 15 minutes, and Next only caches them when GitHub answers 200.
const revalidate = 900;
export const dynamic = "force-dynamic";

// Successful responses can be cached by the CDN; errors must not be.
const CACHE_OK = `public, s-maxage=${revalidate}, stale-while-revalidate=${revalidate}`;
const NO_STORE = { "Cache-Control": "no-store" };

type Day = { date: string; count: number; level: number };
type Payload = { username: string; total: number; days: Day[] };

const LEVELS: Record<string, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

async function fromGraphQL(token: string): Promise<Payload | null> {
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays { date contributionCount contributionLevel }
            }
          }
        }
      }
    }`;

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "portfolio-site",
    },
    body: JSON.stringify({ query, variables: { login: GITHUB_USERNAME } }),
    next: { revalidate },
  });
  if (!res.ok) return null;

  const json = await res.json();
  const calendar =
    json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar) return null;

  const days: Day[] = calendar.weeks.flatMap(
    (week: {
      contributionDays: {
        date: string;
        contributionCount: number;
        contributionLevel: string;
      }[];
    }) =>
      week.contributionDays.map((day) => ({
        date: day.date,
        count: day.contributionCount,
        level: LEVELS[day.contributionLevel] ?? 0,
      })),
  );

  return days.length
    ? { username: GITHUB_USERNAME, total: calendar.totalContributions, days }
    : null;
}

async function fromHtml(): Promise<Payload | null> {
  const res = await fetch(
    `https://github.com/users/${GITHUB_USERNAME}/contributions`,
    { headers: { "User-Agent": "portfolio-site" }, next: { revalidate } },
  );
  if (!res.ok) return null;

  const html = await res.text();
  const days = Array.from(
    html.matchAll(
      /<td[^>]*data-date="([^"]+)"[^>]*data-level="(\d)"[^>]*>[\s\S]*?<\/td>\s*<tool-tip[^>]*>([^<]*)<\/tool-tip>/g,
    ),
  )
    .map(([, date, level, tooltip]) => {
      const countMatch = tooltip.match(/([\d,]+) contribution/);
      return {
        date,
        count: countMatch ? Number(countMatch[1].replace(/,/g, "")) : 0,
        level: Number(level),
      };
    })
    // The page lists cells row by row (all Sundays, then all Mondays…).
    .sort((a, b) => a.date.localeCompare(b.date));

  if (!days.length) return null;

  const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in the last year/);
  return {
    username: GITHUB_USERNAME,
    total: totalMatch
      ? Number(totalMatch[1].replace(/,/g, ""))
      : days.reduce((sum, day) => sum + day.count, 0),
    days,
  };
}

export async function GET() {
  try {
    const token = process.env.GITHUB_TOKEN;
    const data =
      (token ? await fromGraphQL(token).catch(() => null) : null) ??
      (await fromHtml());

    if (!data) {
      return NextResponse.json(
        { error: "GitHub contribution data was not found" },
        { status: 502, headers: NO_STORE },
      );
    }
    return NextResponse.json(data, { headers: { "Cache-Control": CACHE_OK } });
  } catch {
    return NextResponse.json(
      { error: "Unable to load GitHub contributions" },
      { status: 502, headers: NO_STORE },
    );
  }
}
