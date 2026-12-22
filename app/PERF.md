# Performance budgets

Speed is the product. Every change is checked against these numbers.

## How to measure

```bash
npm test          # correctness: lossless dataset encoding, search, conjugation
npm run bench     # engine timings, fails if a budget is exceeded (desktop CPU)
npm run build     # needs the PG* variables loaded (reads Postgres once)
npm run preview   # production build on :4173, no database needed
npm run perf      # Lighthouse, mobile preset (4× CPU slowdown, slow 4G), in a second shell
npm run smoke     # headless: search, reverse lookup, navigation, no data requests after load, offline
```

## Budgets

| Measure | Desktop | Mobile (Lighthouse) |
|---|---|---|
| Search, per keystroke (engine) | ≤ 4 ms (`npm run bench`) | results within one frame |
| Decode + conjugate a new verb | ≤ 1 ms | — |
| Verb → verb navigation, to paint | ≤ 16 ms | ≤ 50 ms |
| Total Blocking Time | — | **≤ 50 ms** |
| Largest Contentful Paint | — | ≤ 1.0 s |
| Cumulative Layout Shift | — | 0 |
| JS / dataset / fonts (compressed) | ≤ 47 KB / ≤ 75 KB / ≤ 45 KB | dataset measured at 70 KB gzipped (2026-12-18) |

## History

### 2026-12-21: group letters shown in full

A letter view was capped at 500 verbs, hiding 1,339 verbs of the 1er groupe (C, D, E, P, R and 2 of A). Only
filter results are capped now. Worst case `/groupe/1?lettre=d` (1,013 links, drawn after mount because the
prerendered page shows A): score 100, TBT **50–80 ms** over two runs; `/groupe/1` and `/groupe/3` stay at 50 ms.
The lever left is prerendering one page per letter (`/groupe/1/d`), so the list comes with the HTML.

### 2026-12-20: static build for GitHub Pages, service worker

`adapter-static`; the layout's server `load` (it only passed the dataset hash) is gone, so pages no longer get a
`__data.json` each: **23,491 → 15,704 files**, 278 → 248 MB. The dataset URL now carries the build version.

The service worker keeps one cache per build: app code, static images, `/`, the `404.html` shell and the dataset
(32 entries, fonts cached on use). Return visits make no network request, and any verb opens offline (smoke checks
with the network cut). GitHub Pages caches every file for only 10 minutes, so without it a return visit re-checks
each file with the server.

Registering it at startup (SvelteKit's default) cost first visits 20–40 ms of TBT, as its install competed with the
page settling; once the dataset was ready, still +50 ms on `/groupe/1`. Registered 3 s after the dataset is
indexed, the difference is inside run-to-run noise. Final build, test server mimicking GitHub Pages (gzip), with
vs without the worker, two runs each:

| Page | Score | TBT without | TBT with |
|---|---|---|---|
| `/` | 100 | 10 ms | 10 ms |
| `/verbe/lire` | 100 | 10–20 ms | 10–30 ms |
| `/verbe/aller?…` | 100 | 0 ms | 0 ms |
| `/groupe/1` | 99–100 | 60–120 ms | 70–90 ms |
| `/groupe/3` | 100 | 50–70 ms | 30–80 ms |

### 2026-12-19: group pages (/groupe/1–3)

Each group is sent already split by first letter (`GroupIndex`, built by `groupIndex()` in the worker or at
build time), so the page sorts nothing. The list is one `{@html}` string: hydration adopts the prerendered links
instead of building ~500 blocks. Filter keys are only computed on the first keystroke.

Profiling found `new Intl.NumberFormat('fr-CA')` costs **77 ms** to construct on a 4× throttled CPU (ICU data
load); `lib/format.ts` `thousands()` replaces it (home page too).

| Page | Score | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|
| `/` | 100 | 0.9 s | 0.9 s | 10 ms | 0.004 |
| `/groupe/1` | 100 | 0.9 s | 0.9 s | 110 → **60 ms** | 0 |
| `/groupe/3` | 100 | 0.8 s | 0.8 s | 60 → **50 ms** | 0 |

Still open: `/groupe/1` is 10 ms over the TBT budget. What is left is first layout and SvelteKit's
after-navigation scan of every `<a>` (it reads each link's `data-sveltekit-*` options), both in proportion to the
number of links shown (502 for A, 1,013 for D). The lever is fewer links per view, e.g. common verbs first
once a frequency list exists.

### 2026-12-18: phase 1 complete, faster form index

The index build parses each form by hand, normalizes only the suffix (stem + suffix, folding is per
character) and stores a single number for forms with one verb: **586 → 291 ms** on desktop. A test checks
that every form of all 7,826 verbs is found under its normalized spelling.

Lighthouse, mobile, three consecutive runs:

| Page | Score | FCP | LCP | TBT | CLS | Bytes |
|---|---|---|---|---|---|---|
| `/` | **100** | 0.8 s | 0.8 s | **0–10 ms** | 0.018 | 199 KiB |
| `/verbe/lire` | **100** | 0.8 s | 0.8 s | **10 ms** | 0.002 | 204 KiB |
| `/verbe/aller?…temps=composes` | **100** | 0.8 s | 0.8 s | **0 ms** | 0.002 | 204 KiB |

**TBT budget met.** Correction to the entry below: the remaining 0.3–0.8 s was not hydration or fonts. On a
throttled CPU, the worker's slower index build competed with the page's own tasks and stretched them;
halving the build removed it. Still open: CLS 0.018 on `/` (budget 0, phase 4 fonts) and navigation
timing (phase 2).

### 2026-12-18: phase 1, dataset in a Web Worker

`lib/dataset.worker.ts` fetches, parses and indexes the dataset off the main thread (worker: 2.5 KB gzipped).
The page talks to it through `lib/dataset.ts`; the engine is `lib/dataset-core.ts`.

Lighthouse, mobile (two runs vary by ±200 ms on TBT):

| Page | Score | FCP | LCP | TBT | CLS | Bytes |
|---|---|---|---|---|---|---|
| `/` | 81 | 0.9 s | 0.9 s | 400–790 ms | 0.018 | 199 KiB |
| `/verbe/lire` | 87 | 0.8 s | 0.8 s | 310–500 ms | 0.002 | 204 KiB |
| `/verbe/aller?…temps=composes` | 90 | 0.8 s | 0.8 s | 430 ms | 0.002 | 204 KiB |

**TBT ↓ ~90 % (≈ 5 s → 0.3–0.8 s).** No long task comes from the dataset any more. What remains is
the HTML document's style and layout (~270 ms simulated, also on the small home page, likely
font swaps re-laying out the page) and Svelte hydration (~110–280 ms). Both are phase 2 / phase 4
work; the 50 ms budget is **not met yet**.

`npm run smoke`: all checks pass, no data requests after the first load. Its navigation timings
(47–85 ms) are headless software rendering and are not comparable to the earlier real-Chrome 25–40 ms.

### 2026-12-18: baseline (before phase 1)

Engine (`npm run bench`, desktop, median):

| Step | ms |
|---|---|
| parse dataset | 16.7 |
| parse + form index | 586 |
| search ("a", "al", "aller", "irions", "apeller", "manjer", "zzzzzz") | 0.3–1.5 |
| decode + conjugate a new verb | 0.03 |

Lighthouse, mobile:

| Page | Score | FCP | LCP | TBT | CLS | Bytes |
|---|---|---|---|---|---|---|
| `/` | 70 | 0.9 s | 0.9 s | **4,910 ms** | 0.015 | 201 KiB |
| `/verbe/lire` | 70 | 0.8 s | 0.8 s | **4,990 ms** | 0.002 | 205 KiB |
| `/verbe/aller?…temps=composes` | 84 | 0.8 s | 0.8 s | 650 ms | 0.002 | 205 KiB |

The blocking time is the dataset parse and form index build running on the main thread right after load. Phase 1 moves them to a Web Worker.
