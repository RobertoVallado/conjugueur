# Conjugueur — app

The SvelteKit site, served as static files from GitHub Pages. Speed is the top goal: budgets and measurements in [PERF.md](PERF.md).

## How it works

- **Build:** `src/lib/server/data.ts` reads `raw_verbs` from Postgres once, writes the whole dataset to one compact file (`/data/dataset.txt`, ~70 KB gzipped) and prerenders every page. The live site never touches the database.
- **Browser:** after first paint, a Web Worker loads the dataset and answers search, verb and group requests locally.
- **Offline:** a few seconds later the service worker caches the app and the dataset, one cache per build. Return visits load from the device, and any verb opens offline.
- **SEO:** a prerendered page per verb with title, description, canonical URL, Open Graph and JSON-LD (`src/lib/Seo.svelte`), plus `/sitemap.xml`.

| File | Role |
|---|---|
| `src/lib/data.ts` | Dataset format: encode, parse, accent folding, sound-alike keys |
| `src/lib/dataset-core.ts` | The engine: verb lookup, form index, search, groups (runs in the worker and in tests) |
| `src/lib/dataset.ts` / `dataset.worker.ts` | Page ↔ worker messaging |
| `src/lib/conjugate.ts` | Compound and passive tenses, pronouns, mood tables |
| `src/routes/verbe/`, `src/routes/groupe/` | Verb and group pages |
| `src/service-worker/` | Offline cache |
| `scripts/deploy.sh` | Publishes `build/` to the `gh-pages` branch (`static/CNAME` sets the domain) |

## Commands

```bash
npm install
npm test                 # correctness (no database needed)
npm run bench            # engine speed budgets
npm run check            # types

# needs the PG* variables (template: ../.env.example)
set -a; . /path/to/your/conjugueur.env; set +a
npm run build && npm run preview
npm run smoke            # headless checks against the preview, offline included
npm run perf             # Lighthouse, mobile preset
npm run deploy           # publish build/ to GitHub Pages
```
