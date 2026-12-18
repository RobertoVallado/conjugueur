import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { encodeVerb } from '../src/lib/data';
import type { VerbDoc } from '../src/lib/types';

// The committed Lefff export (data/dataset/french_verbs.jsonl) is the same data
// as raw_verbs in Postgres, so tests and benchmarks run without a database.
const path = fileURLToPath(new URL('../../data/dataset/french_verbs.jsonl', import.meta.url));

export const docs: VerbDoc[] = readFileSync(path, 'utf8')
	.trim()
	.split('\n')
	.map((l) => JSON.parse(l))
	.sort((a, b) => a.infinitive.localeCompare(b.infinitive, 'fr-CA'));

/** The same text the build writes to /data/dataset.txt. */
export const datasetText = docs.map(encodeVerb).join('\n');
