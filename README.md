# MovieFlix · Streaming-style discovery

A React + Vite single-page app for browsing TMDB catalog data through a Vercel-hosted TMDB proxy. Designed as a layered, production-ready prototype that can be promoted to a real streaming product.

## Highlights

- **Server-only TMDB credentials** — keys live in Vercel Functions, never in the browser bundle.
- **Edge-cached responses** via `s-maxage` / `stale-while-revalidate` cache headers.
- **Real `/search` route** with `URLSearchParams` and cancellation via `AbortController`.
- **Graceful fallbacks** — every image has an inline SVG poster fallback; every fetch has loading/error states.
- **Vercel-ready** — `vercel.json` rewrites handle SPA deep links; `/api/*` resolves to serverless functions first.

## Architecture (Phase 1)

```
Browser  ─►  Vercel Edge  ─►  /api/tmdb/*  ─►  TMDB API (server-side)
                                       │
                                       └─► Cache-Control: s-maxage=…; stale-while-revalidate=…
```

## Project structure

```
api/
├── _tmdb.js                # shared TMDB fetch helper (timeout, cache headers)
├── health.js
└── tmdb/
    ├── discover.js
    ├── search.js
    ├── trending.js
    └── movie/
        ├── [id].js
        └── [id]/videos.js
src/
├── components/
│   ├── Banner.jsx          # Featured hero
│   ├── Footer.jsx
│   ├── MediaCard.jsx       # Poster / backdrop card with fallback
│   ├── Navbar.jsx          # Scroll-aware nav + search
│   └── Row.jsx             # Horizontal carousel
├── context/MyListContext.jsx
├── hooks/
│   ├── useFetch.js         # AbortController-aware fetcher
│   ├── useMovieTrailer.js
│   └── useMyList.js        # localStorage fallback
├── lib/apiClient.js        # fetch wrapper with normalized errors
├── pages/
│   ├── Home.jsx
│   ├── Movies.jsx
│   ├── TVShows.jsx
│   ├── MyList.jsx
│   ├── Search.jsx
│   └── MovieDetail.jsx
├── utils/
│   ├── constants.js        # image URL helpers, truncate
│   └── requests.js         # /api/tmdb/* URLs
├── App.jsx
├── App.css
└── main.jsx
public/
├── favicon.svg
└── poster-fallback.svg
vercel.json
.env.example
```

## Local development

```bash
cp .env.example .env.local
# fill in TMDB_API_KEY or TMDB_API_TOKEN

npm install
npm run dev
```

The Vite dev server proxies `/api/*` directly to Vercel Functions via the same paths during `vercel dev`, or you can run the Vercel CLI alongside.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run lint` | ESLint |
| `npm run check` | `lint` + `build` (CI gate) |
| `npm run preview` | Preview the built bundle |

## Environment variables

Server-only (set in Vercel → Project → Settings → Environment Variables):

| Variable | Notes |
|----------|-------|
| `TMDB_API_KEY` | TMDB v3 API key |
| `TMDB_API_TOKEN` | TMDB v4 read access token (preferred) |
| `TMDB_BASE_URL` | Defaults to `https://api.themoviedb.org/3` |

Client-safe (only public values here, never secrets):

| Variable | Notes |
|----------|-------|
| `VITE_TMDB_IMAGE_BASE_URL` | Image CDN base. Defaults to `https://image.tmdb.org/t/p`. |

See `.env.example`.

## Deploying to Vercel

1. Push to GitHub.
2. Vercel → **New Project** → import the repo.
3. Framework preset: **Vite**. Build: `npm run build`. Output: `dist`.
4. Add the three server-only `TMDB_*` variables.
5. Every PR gets a preview URL; `main` is production.

## Roadmap

- **Phase 2** — auth + Supabase Postgres for synced watchlists.
- **Phase 3** — TanStack Query, infinite scroll, genre/year/language filters, analytics.
- **Phase 4** — licensed media plane with HLS playback and signed URLs.

Attribution: metadata provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.