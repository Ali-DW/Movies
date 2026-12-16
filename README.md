# YML · Your Movie List

Discover movies, keep a watchlist, rate what you've seen and curate your own collections.
Created by Ali Slil. Live at **https://ali-dw.github.io/Movies/**.

Movie data comes from [TMDB](https://www.themoviedb.org/). Your library lives only in your browser: there is no account and nothing is sent to a server.

## Features

**Discover**
- Home page with a trending-movies slideshow (trailers included), plus rows for *Up next on your watchlist*, *Trending*, *Because you liked…*, *Popular*, *In theaters*, *Coming soon* and *All-time greats*, and a genre browser.
- Discover page with categories (Popular, Trending, Top Rated, In Theaters, Coming Soon, Premium 8+), combinable filters (genres, minimum rating, year range, runtime, original language, keyword), one-click presets, sorting, grid or list view and pagination. Every filter lives in the URL, so any result page can be bookmarked or shared.
- Instant search for movies and people, with recent searches and keyboard navigation (press <kbd>/</kbd> or <kbd>Ctrl</kbd>/<kbd>⌘</kbd> <kbd>K</kbd> anywhere).

**Movie and person pages**
- Trailer player, TMDB score, age rating, runtime, director and writers.
- Where to watch (streaming, rent and buy) for your country, powered by JustWatch.
- Cast and crew, videos, the rest of the franchise, recommendations and similar movies.
- Facts: budget, box office, profit, production companies, languages and keywords. Keywords link to matching movies.
- Person pages with biography, best-known movies and a filmography by department.

**Your library**
- Watchlist, favorites, watched history (with editable watch dates) and 1–10 ratings.
- Collections with poster mosaics: create, rename, delete, and add movies from search.
- An overview with totals, time watched, average rating and charts (your year in movies, how you rate, favorite genres, decades). Each chart has a table view.
- *Pick for me* chooses something from your watchlist when you can't decide.
- Undo for every change, quick actions on every poster, and filters, sorting and grid/list views on every list.

**Everywhere**
- Dark, light or system theme. Responsive from phones (bottom tab bar, bottom sheets) to wide screens.
- Keyboard and screen-reader friendly. Respects *reduce motion*.
- **Family-friendly mode** (on by default) limits lists to movies rated up to PG-13 and asks before opening a higher-rated movie. Explicit titles are always hidden.
- Backup and restore from Settings. Backups from the previous version of the app work too.

## Getting started

Requirements: Node.js 20.19 or newer (CI uses Node 24).

```bash
npm install
cp .env.example .env.local   # then put your TMDB key in .env.local
npm run dev                  # http://localhost:3000
```

Get a key at https://www.themoviedb.org/settings/api and set **one** of these in `.env.local`:

```ini
TMDB_ACCESS_TOKEN=...   # "API Read Access Token" (preferred)
TMDB_API_KEY=...        # "API Key"
```

The dev server runs a small built-in proxy at `/tmdb` that adds the key on the server side. The key is never sent to the browser.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Production build into `dist/` (needs `VITE_TMDB_PROXY_URL`, see below) |
| `npm run preview` | Serve the production build at http://localhost:4173/Movies/ |
| `npm test` | Run the test suite (Vitest) |
| `npm run lint` | Lint everything (ESLint) |
| `npm run check:secrets` | Fail if anything that looks like a TMDB credential is in `dist/` |

To try a production build locally against the built-in proxy:

```bash
VITE_TMDB_PROXY_URL=/tmdb npm run build && npm run preview
```

## Security

The first version of the app had the TMDB API key written into the source code. That put it in the public JavaScript bundle and in the git history, where anyone could copy and use it. This version works differently:

- **The key lives only on a server.** In production, the browser calls a small [Cloudflare Worker](proxy/) that holds the key as an encrypted secret and adds it to each request. In development, the Vite dev server does the same job.
- **The proxy is locked down.** It accepts only `GET`/`HEAD` requests to an allowlist of read-only TMDB endpoints. It strips credential parameters sent by the client, refuses browsers on other websites (`ALLOWED_ORIGINS`), rate-limits each visitor and never passes TMDB's headers back. The same code runs in the Worker and in the dev server, and it is covered by tests.
- **Strict Content Security Policy.** The production page may only run its own scripts, load images from TMDB and YouTube, and embed videos from `youtube-nocookie.com`.
- **Untrusted data is sanitized.** Everything read from `localStorage` or an imported backup is validated field by field: types, lengths, ids, image paths and dates. External links must be `http(s)`, and YouTube ids are validated before they reach an embed URL.
- **Smaller attack surface.** No source maps are published, the app refuses to run inside other sites' frames, and adult titles are blocked even from direct links.
- **Checks in CI.** Every deploy runs the linter, the tests, `npm audit` on production dependencies, and a secret scan of the built files.

> [!IMPORTANT]
> The old key is still in this repository's git history and in copies of the old site, so treat it as public. **Regenerate it** at https://www.themoviedb.org/settings/api, then put the new key only in the Worker secret and your `.env.local`.

## Deploying

The site is hosted on GitHub Pages and the TMDB proxy on Cloudflare Workers (the free plan is enough).

**1. Deploy the proxy**

```bash
cd proxy
npm install
npx wrangler login
npx wrangler secret put TMDB_ACCESS_TOKEN   # or: npx wrangler secret put TMDB_API_KEY
npx wrangler deploy
```

Wrangler prints the Worker's URL, for example `https://yml-tmdb-proxy.<your-subdomain>.workers.dev`. If you host the site somewhere other than `https://ali-dw.github.io`, add that origin to `ALLOWED_ORIGINS` in [proxy/wrangler.toml](proxy/wrangler.toml) and deploy again.

**2. Point the site at the proxy**

In the GitHub repository, open *Settings → Secrets and variables → Actions → Variables* and add a repository variable named `TMDB_PROXY_URL` set to the Worker URL. It is a variable, not a secret: the URL is public, and the key stays in Cloudflare.

**3. Publish**

Under *Settings → Pages*, set *Source* to **GitHub Actions**. Every push to `main` then runs [the workflow](.github/workflows/deploy.yml): it lints, tests, audits, builds, checks the build for secrets and publishes `dist/`. The build fails on purpose if `TMDB_PROXY_URL` is missing.

## Project structure

```
proxy/                  Cloudflare Worker that keeps the TMDB key server-side
  src/handler.js        request rules shared by the Worker and the dev server
scripts/                Vite plugins (dev proxy, CSP) and the secret scanner
src/
  main.jsx, router.jsx  app entry and routes (pages are loaded on demand)
  pages/                Home, Discover, Search, Movie, Person, Settings, library/…
  components/           ui/ (design system), layout/, movie/, details/, discover/, library/
  hooks/                small React hooks (theme, hotkeys, in-view, filters…)
  lib/                  TMDB client, query cache, library store, validation, formatting
  styles/index.css      Tailwind CSS v4 theme (colors, fonts, animations)
```

Built with React 19, React Router 7, Vite and Tailwind CSS 4, with icons from [Lucide](https://lucide.dev). Tests use Vitest and Testing Library.

## Your data

The library is stored in your browser's `localStorage` under the same keys as the first version of the app (`moviehub-*`), so existing data carries over. Clearing site data in the browser deletes it. Use *Settings → Backup & restore* to download a backup or move your library to another device.

## Credits

- Movie data and images: [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.
- Streaming availability: [JustWatch](https://www.justwatch.com/), via TMDB.
- Icons: [Lucide](https://lucide.dev) (ISC License). Fonts: Inter and Instrument Serif (SIL Open Font License).
