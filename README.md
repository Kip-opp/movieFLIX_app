# MovieFlix · Streaming-style discovery

A React + Vite single-page app for browsing TMDB catalog data through a Vercel-hosted TMDB proxy. Designed as a layered, production-ready prototype that can be promoted to a real streaming product.

## Highlights

- **Server-only TMDB credentials** — keys live in Vercel Functions, never in the browser bundle.
- **Edge-cached responses** via `s-maxage` / `stale-while-revalidate` cache headers.
- **Real `/search` route** with `URLSearchParams` and cancellation via `AbortController`.
- **Graceful fallbacks** — every image has an inline SVG poster fallback; every fetch has loading/error states.
- **Vercel-ready** — `vercel.json` rewrites handle SPA deep links; `/api/*` resolves to serverless functions first.

## Architecture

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
├── ai/
│   ├── search.js            # optional natural-language search
│   └── searchValidation.js
├── previews/
│   └── [mediaType]/[id].js  # validated movie and TV preview lookup
└── tmdb/
    ├── discover.js
    ├── genreIds.js
    ├── genres/[mediaType].js
    ├── recommendations.js
    ├── search.js
    ├── trending.js
    ├── movie/
    │   ├── [id].js
    │   └── [id]/videos.js
    └── tv/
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

The Vite development server uses the included API middleware to run the handlers in `api/` at their `/api/*` paths. No Vercel CLI is needed for local development. Configure a TMDB key or read token in `.env.local` for live catalogue requests.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run lint` | ESLint |
| `npm test` | Run the focused API and utility test suite |
| `npm run check` | `lint` + `test` + `build` (pre-push gate) |
| `npm run preview` | Preview the built bundle |

## Environment variables

Server-only (set in Vercel → Project → Settings → Environment Variables):

| Variable | Notes |
|----------|-------|
| `TMDB_API_TOKEN` | TMDB v4 read access token (recommended); configure this or `TMDB_API_KEY` |
| `TMDB_API_KEY` | TMDB v3 API key; configure this or `TMDB_API_TOKEN` |
| `TMDB_BASE_URL` | Optional; defaults to `https://api.themoviedb.org/3` |

Client-safe (only public values here, never secrets):

| Variable | Notes |
|----------|-------|
| `VITE_TMDB_IMAGE_BASE_URL` | Image CDN base. Defaults to `https://image.tmdb.org/t/p`. |

See `.env.example`.

Ask MovieFlix uses the optional server-only `OPENAI_API_KEY`. Preview fallback lookup uses the optional server-only `KINOCHECK_API_KEY`. Literal TMDB title search and TMDB-sourced previews work without these optional keys.



## Roadmap

- **Phase 2** — auth + Supabase Postgres for synced watchlists.
- **Phase 3** — TanStack Query, infinite scroll, genre/year/language filters, analytics.
- **Phase 4** — licensed media plane with HLS playback and signed URLs.

Attribution: metadata provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
