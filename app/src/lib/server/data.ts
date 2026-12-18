import { createHash } from 'node:crypto';
import { sql } from './db';
import { encodeVerb } from '../data';
import type { AuxDocs, VerbDoc } from '../types';

export interface ServerData {
	version: string; // hash of the dataset text, for cache-busting its URL
	text: string; // the browser dataset (see lib/data.ts)
	docs: Map<string, VerbDoc>;
	aux: AuxDocs;
	stats: { verbs: number; g1: number; g2: number; g3: number };
}

// Read Postgres once per process. Pages are prerendered, so in production
// this runs once per build and never at request time.
let cache: Promise<ServerData> | null = null;

export function serverData(): Promise<ServerData> {
	return (cache ??= (async () => {
		const rows = await sql<{ doc: VerbDoc }[]>`
			select doc from raw_verbs order by doc->>'infinitive' collate "fr-CA-x-icu"`;
		const text = rows.map((r) => encodeVerb(r.doc)).join('\n');
		const docs = new Map(rows.map((r) => [r.doc.infinitive, r.doc]));
		const byGroup = (g: number) => rows.filter((r) => r.doc.group === g).length;
		return {
			version: createHash('sha256').update(text).digest('hex').slice(0, 12),
			text,
			docs,
			aux: { avoir: docs.get('avoir')!, etre: docs.get('être')! },
			stats: { verbs: rows.length, g1: byGroup(1), g2: byGroup(2), g3: byGroup(3) }
		};
	})());
}
