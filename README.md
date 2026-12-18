# Conjugueur

A fast French verb conjugator for students learning French in Quebec. Type an infinitive, a conjugated form (*irions*) or a misspelling (*manjer*), and the conjugation appears instantly.

**Site:** [conjugueur.robertovallado.dev](https://conjugueur.robertovallado.dev)

## How it works

- **Data:** 7,826 verbs from the Lefff lexicon, built by `data/build.py` into `data/dataset/`.
- **Database:** a self-hosted PostgreSQL 16, never exposed to the internet. Only the build reads it.
- **Site:** SvelteKit prerenders a static page per verb and ships the whole dataset (~70 KB gzipped) to the browser, where a Web Worker runs search and conjugation. No server calls after the first load.

## Running it

```bash
cd app && npm install && npm test   # tests need no database
```

`npm run dev` and `npm run build` read the verbs from PostgreSQL through the `PG*` variables (template: [`.env.example`](.env.example)). To load your own copy, in `psql` from the repository root:

```sql
create table raw_verbs (id serial primary key, doc jsonb not null, loaded timestamptz default now());
\copy raw_verbs (doc) from 'data/dataset/french_verbs.jsonl' with (format csv, quote e'\x01', delimiter e'\x02')
```

More in [`app/README.md`](app/README.md).

## Credits

- **Data:** Lefff by Benoît Sagot, Inria (LGPL-LR), via [`french-verbs-lefff`](https://www.npmjs.com/package/french-verbs-lefff) and [`french-verbs-transitive`](https://www.npmjs.com/package/french-verbs-transitive) by Ludan Stoecklé, [RosaeNLG](https://rosaenlg.org) (transitive list: CC BY-SA 3.0)
- **Software:** [SvelteKit](https://svelte.dev), [Tailwind CSS](https://tailwindcss.com), [Vite](https://vite.dev), [Vitest](https://vitest.dev), [PostgreSQL](https://www.postgresql.org), [postgres.js](https://github.com/porsager/postgres), [Lighthouse](https://github.com/GoogleChrome/lighthouse), [Puppeteer](https://pptr.dev)
- **Fonts:** [Inter](https://rsms.me/inter/) and [Space Grotesk](https://github.com/floriankarsten/space-grotesk) via [Fontsource](https://fontsource.org) (OFL 1.1)

Built by [Roberto Vallado](https://github.com/RobertoVallado).

## Licence

Source available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md): free to read, run, learn from and adapt for noncommercial use (personal, educational, research). Commercial use is not permitted. The verb data in `data/dataset/` keeps its own licences (LGPL-LR for Lefff, CC BY-SA 3.0 for the transitive list); see [`NOTICE`](NOTICE).
