# Aromal Ramesh — Portfolio

Personal site for Aromal Ramesh, GTM Engineer. Built with **Next.js 14**, **TypeScript**, **Tailwind CSS** and **Framer Motion**, and deployed on Vercel.

---

## Features

- Next.js 14 (App Router) + TypeScript
- Dark / light mode (defaults to dark) via `next-themes`; every section follows the theme
- Fully responsive — desktop, tablet, mobile
- Live GitHub contribution graph (GraphQL API, with a scrape fallback — never fake data)
- Tech stack pills with local brand logos
- Selected projects grid with screenshots (optimized with `next/image`)
- Work experience timeline
- Bookshelf of published titles
- Contact form: Zod validation, Nodemailer delivery, plain-text auto-reply, honeypot, Redis-backed rate limit
- Spotify "now / last played" widget with a fallback track
- Quote and GymCat pixel-art frame
- SEO: metadata, generated Open Graph / Twitter image, sitemap, robots.txt, `Person` structured data
- Accessibility: keyboard nav, aria labels, respects reduced motion
- CI: lint, type-check and build on every pull request

---

## Project Structure

```
aromal-portfolio/
├── .github/workflows/ci.yml    # Lint + type-check + build on PRs
├── app/
│   ├── layout.tsx              # Root layout, fonts, SEO metadata, JSON-LD
│   ├── page.tsx                # Home (composes all sections)
│   ├── globals.css             # Tailwind + theme variables
│   ├── about/page.tsx          # About page (bio, skills, education, certs)
│   ├── opengraph-image.tsx     # Generated social share image
│   ├── twitter-image.tsx       #   (same image for X)
│   ├── sitemap.ts / robots.ts  # Search engine files
│   └── api/
│       ├── contact/route.ts              # Contact form (Nodemailer)
│       ├── spotify/route.ts              # Spotify now / recently played
│       └── github-contributions/route.ts # Contribution calendar
├── components/
│   ├── layout/                 # Navbar, Footer, ThemeProvider
│   ├── sections/               # Hero, ContributionGraph, TechStack, Projects,
│   │                           #   WorkExperience, Bookshelf, Contact, Quote,
│   │                           #   GymCatFrame
│   └── ui/                     # ThemeToggle, NowPlaying, TechPills
├── lib/
│   ├── data.ts                 # ← most of your content lives here
│   ├── books.ts                # Bookshelf titles
│   ├── og-image.tsx            # Share image layout
│   ├── rate-limit.ts           # Contact form rate limiter
│   ├── site.ts                 # Canonical site URL
│   └── utils.ts
├── public/                     # resume.pdf, images/
├── .env.example
└── ...config files
```

---

## Quick Start

```bash
# 1. Install
npm install

# 2. Environment variables
cp .env.example .env.local
#    then fill in the values (see below)

# 3. Add your resume
#    Drop your PDF at:  public/resume.pdf

# 4. Run
npm run dev        # → http://localhost:3000
```

---

## Customizing Content

**Most content is in `lib/data.ts`:**

| What | Where |
|------|-------|
| Name, title, bio, email, location, booking link | `PERSONAL_INFO` |
| Social links (GitHub, LinkedIn, X, email) | `SOCIAL_LINKS` |
| Tech stack logos | `TECH_STACK` |
| Featured projects | `PROJECTS` |
| Work experience | `EXPERIENCE` |
| Spotify fallback track | `SPOTIFY_FALLBACK` |
| Quote | `QUOTE` |
| Bookshelf | `lib/books.ts` |

The About page content (education, certifications) is in `app/about/page.tsx`.
The "Schedule a call" option in Contact only appears once `PERSONAL_INFO.calendarUrl` is set.

---

## Environment Variables

```env
# Contact form (Gmail example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password      # use an App Password, not your login
CONTACT_TO_EMAIL=aaromalrm@gmail.com

# Site URL — set once you have a custom domain. On Vercel it otherwise
# falls back to the project's production URL automatically.
NEXT_PUBLIC_SITE_URL=https://your-domain.com

# Spotify (optional — see below)
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REFRESH_TOKEN=

# Contact form rate limit (recommended in production — see below)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# GitHub contribution graph (optional)
GITHUB_TOKEN=
```

**Rate limiting:** the contact form allows 5 messages per IP per hour. On
Vercel each serverless instance has its own memory, so set up a free Upstash
Redis database (Vercel → Storage → Upstash, or upstash.com) and add its REST
URL and token; `KV_REST_API_URL` / `KV_REST_API_TOKEN` also work. Without
them the limit is in-memory only. The form also has a hidden honeypot field
that silently drops bot submissions.

**GitHub graph:** with `GITHUB_TOKEN` set, contributions come from GitHub's
GraphQL API. Without it the site parses your public contributions page, which
can break if GitHub changes its markup. If both fail, the graph shows an empty
grid with a link to your profile — never made-up data.

**Gmail App Password:** enable 2FA on your Google account, then go to
myaccount.google.com → Security → App passwords → generate one for "Mail".

---

## Spotify "Last Played" Integration

Without setup, the widget shows the fallback track from `lib/data.ts`. To show your **real** most-recent track:

1. Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) → **Create App**.
2. Set a Redirect URI of `http://localhost:3000` (any valid URL works for this one-time step).
3. Copy your **Client ID** and **Client Secret** into `.env.local`.
4. Get a **refresh token** (one time). In your browser, visit (replace CLIENT_ID):
   ```
   https://accounts.spotify.com/authorize?client_id=CLIENT_ID&response_type=code&redirect_uri=http://localhost:3000&scope=user-read-currently-playing%20user-read-recently-played
   ```
   Approve, then copy the `code=...` value from the URL you're redirected to.
5. Exchange it for a refresh token (run in a terminal; replace the placeholders):
   ```bash
   curl -X POST https://accounts.spotify.com/api/token \
     -H "Content-Type: application/x-www-form-urlencoded" \
     -d "grant_type=authorization_code&code=THE_CODE&redirect_uri=http://localhost:3000&client_id=CLIENT_ID&client_secret=CLIENT_SECRET"
   ```
6. Copy the `refresh_token` from the response into `SPOTIFY_REFRESH_TOKEN`.

The `/api/spotify` route refreshes the access token automatically on each request. Done — your last-played song now shows live.

---

## Deploying: GitHub → Vercel → Your Domain

### Step 1 — Test locally
```bash
npm install
npm run dev
```
Confirm everything looks right and edit `lib/data.ts` as needed.

### Step 2 — Push to GitHub
Create a new **empty** repo on GitHub (no README/.gitignore). Then:
```bash
git init
git add .
git commit -m "Initial commit: portfolio"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```
`.gitignore` already excludes `node_modules` and `.env.local`, so your secrets stay private.

### Step 3 — Deploy to Vercel
1. Go to [vercel.com](https://vercel.com) → sign in with GitHub.
2. **Add New → Project** → import your repo.
3. Framework preset auto-detects **Next.js** — no config needed.
4. Expand **Environment Variables** and add everything from your `.env.local`
   (SMTP_*, CONTACT_TO_EMAIL, NEXT_PUBLIC_SITE_URL, and Spotify keys if used).
5. Click **Deploy**. In ~1 minute you get a live URL like `your-repo.vercel.app`.

### Step 4 — Connect your custom domain
1. In the Vercel project → **Settings → Domains** → add your domain.
2. Vercel shows the DNS records to set. At your registrar (GoDaddy, Namecheap, etc.):
   - **Root domain** (`example.com`): add an `A` record → Vercel's IP (Vercel shows it, currently `76.76.21.21`).
   - **www**: add a `CNAME` record → `cname.vercel-dns.com`.
3. Wait for DNS to propagate (minutes to a couple hours). Vercel auto-issues a free SSL cert, so `https://` just works.

> No domain yet? You can buy one directly inside Vercel and it configures automatically.

### Ongoing updates
Every `git push` to `main` triggers an automatic rebuild + redeploy on Vercel. That's your whole update workflow.

---

## Before You Ship — Checklist

- [ ] `public/resume.pdf` added (so the Resume link works)
- [ ] `lib/data.ts` reviewed — email, social URLs, projects, GitHub links
- [ ] `.env.local` filled in (contact form + optional Spotify)
- [ ] `NEXT_PUBLIC_SITE_URL` set in Vercel once you have a custom domain
- [ ] Upstash Redis env vars set in Vercel (contact form rate limit)

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript check |

---

## Alternative: Resend for email

Simpler than SMTP. `npm install resend`, then swap the Nodemailer block in
`app/api/contact/route.ts` for a `resend.emails.send(...)` call and add
`RESEND_API_KEY` to your env.

---

## License

MIT — use this freely as a base for your own portfolio.

**Aromal Ramesh** · aaromalrm@gmail.com
