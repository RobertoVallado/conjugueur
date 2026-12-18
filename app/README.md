# Conjugueur — app

The SvelteKit site, to be served at https://conjugueur.robertovallado.dev. Speed is the top goal: see [PERF.md](PERF.md) for the budgets and measurements.

## How it works

- **Build time:** `src/lib/server/data.ts` reads `raw_verbs` from Postgres once, encodes every verb into one compact text file (`/data/dataset.txt`, ~70 KB gzipped), and every page is prerendered. The running site never needs the database.
- **Browser:** after first paint, a Web Worker (`src/lib/dataset.worker.ts`) downloads the dataset, then answers search and verb requests locally. Opening another verb makes no network request.

- **SEO:** every verb has its own prerendered page with a descriptive title (`Conjugaison du verbe lire | conjugueur`), a meta description with real forms, a canonical URL (views like `?voix=passive` count as the same page), Open Graph tags and JSON-LD (`src/lib/Seo.svelte`). `/sitemap.xml` lists all 7,826 verbs and `robots.txt` points to it. Site constants are in `src/lib/site.ts`.

| File | Role |
|---|---|
| `src/lib/data.ts` | Dataset format: encode, parse, decode, accent folding, sound-alike keys |
| `src/lib/dataset-core.ts` | The engine: verb lookup, form index, search (runs in the worker and in tests) |
| `src/lib/dataset.ts` / `dataset.worker.ts` | Page ↔ worker messaging |
| `src/lib/conjugate.ts` | Compound and passive tenses, pronouns, mood tables |
| `src/routes/verbe/[infinitive]/` | The verb page |

## Commands

```bash
npm install
npm test                 # correctness (no database needed: uses data/dataset/)
npm run bench            # speed budgets for the engine
npm run check            # types

# build and preview: needs the PG* variables (template: ../.env.example)
set -a; . /path/to/your/conjugueur.env; set +a
npm run build && npm run preview
npm run smoke            # headless checks against the preview (CHROME=/path/to/chrome)
npm run perf             # Lighthouse, mobile preset
```

After a rebuild, restart `npm run preview`: it only serves the files that existed when it started.
