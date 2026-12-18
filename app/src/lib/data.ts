// The browser dataset: every verb's simple tenses and participles, ~70 KB gzipped (2 MB raw).
// Built from Postgres at build time (lib/server/data.ts), decoded here in the browser.
//
// One line per verb:  infinitive|group|aux|transitive|f0 f1 … f52
// Each form is stored relative to the infinitive: a number of characters to drop
// from its end, then the suffix to add. lire + "2sons" = li + sons = lisons.
// "-" = no form (defective verb), "=" = same as the infinitive.
import type { VerbDoc } from './types';

/** Slot order: tense t × 6 + person, then the 5 participles. */
export const SLOTS: [string, string][] = [
	['indicatif', 'present'],
	['indicatif', 'imparfait'],
	['indicatif', 'passe_simple'],
	['indicatif', 'futur_simple'],
	['conditionnel', 'present'],
	['subjonctif', 'present'],
	['subjonctif', 'imparfait'],
	['imperatif', 'present']
];
export const PARTICIPLES = ['participe présent', 'participe passé', 'participe passé', 'participe passé', 'participe passé'];
export const SLOT_COUNT = SLOTS.length * 6 + PARTICIPLES.length; // 53
const SOURCE = 'lefff-3.4.0';
const AUX = { a: 'avoir', e: 'être', b: 'avoir/être' } as const;

const FOLD: Record<string, string> = {};
for (const [base, chars] of Object.entries({
	a: 'àâäáã', c: 'ç', e: 'éèêëẽ', i: 'îïíì', o: 'ôöóòõ', u: 'ùûüú', y: 'ÿý', n: 'ñ', oe: 'œ', ae: 'æ', "'": '’'
}))
	for (const ch of chars) FOLD[ch] = base;

/** Same idea as ext.f_norm in Postgres: lower case, no accents, œ/æ spelled out. */
export function norm(s: string): string {
	const l = s.toLowerCase().trim();
	if (/^[a-z' -]*$/.test(l)) return l; // fast path: nothing to fold
	let out = '';
	for (const ch of l) out += FOLD[ch] ?? ch;
	return out;
}

/**
 * Sound-alike key for typo search, tuned to learners' spelling mistakes:
 * doubled letters (apeller → appeler), ge/je (manjer → manger), qu/k/c
 * (aquerir → acquérir), ph/f, and silent h at the start.
 */
export function soundKey(normalized: string): string {
	return normalized
		.replace(/^h/, '')
		.replace(/ph/g, 'f')
		.replace(/g(?=[eiy])/g, 'j')
		.replace(/c(?=[eiy])/g, 's')
		.replace(/cqu|qu|ck|cq|c|q/g, 'k')
		.replace(/(.)\1+/g, '$1');
}

export function slotsOf(doc: VerbDoc): (string | null)[] {
	const out: (string | null)[] = [];
	for (const [m, t] of SLOTS) {
		const a = doc.tenses[m]?.[t];
		for (let p = 0; p < 6; p++) out.push(a?.[p] ?? null);
	}
	const pp = doc.participles;
	out.push(pp.present, pp.past?.ms ?? null, pp.past?.fs ?? null, pp.past?.mp ?? null, pp.past?.fp ?? null);
	return out;
}

export function encodeVerb(doc: VerbDoc): string {
	const inf = doc.infinitive;
	const enc = (f: string | null) => {
		if (f == null) return '-';
		if (f === inf) return '=';
		let k = 0;
		while (k < inf.length && k < f.length && inf[k] === f[k]) k++;
		const drop = inf.length - k;
		return (drop ? String(drop) : '') + f.slice(k);
	};
	const aux = doc.auxiliary === 'avoir' ? 'a' : doc.auxiliary === 'être' ? 'e' : 'b';
	return `${inf}|${doc.group}|${aux}|${doc.transitive ? 1 : 0}|${slotsOf(doc).map(enc).join(' ')}`;
}

export interface VerbEntry {
	infinitive: string;
	key: string; // norm(infinitive)
	sound: string; // soundKey(key)
	group: 1 | 2 | 3;
	auxiliary: VerbDoc['auxiliary'];
	transitive: boolean;
	packed: string; // encoded forms, decoded on demand
}

export function parseLine(line: string): VerbEntry {
	const [infinitive, g, a, t, packed] = line.split('|');
	const key = norm(infinitive);
	return {
		infinitive,
		key,
		sound: soundKey(key),
		group: Number(g) as 1 | 2 | 3,
		auxiliary: AUX[a as keyof typeof AUX],
		transitive: t === '1',
		packed
	};
}

export function decodeForms(e: VerbEntry): (string | null)[] {
	const inf = e.infinitive;
	return e.packed.split(' ').map((s) => {
		if (s === '-') return null;
		if (s === '=') return inf;
		const m = /^(\d*)(.*)$/.exec(s)!;
		return inf.slice(0, inf.length - Number(m[1] || 0)) + m[2];
	});
}

export function toDoc(e: VerbEntry): VerbDoc {
	const f = decodeForms(e);
	const tenses: VerbDoc['tenses'] = {};
	SLOTS.forEach(([m, t], i) => {
		const six = f.slice(i * 6, i * 6 + 6);
		(tenses[m] ??= {})[t] = six.every((x) => x == null) ? null : six;
	});
	const [ppr, ms, fs, mp, fp] = f.slice(48);
	return {
		infinitive: e.infinitive,
		group: e.group,
		auxiliary: e.auxiliary,
		transitive: e.transitive,
		source: SOURCE,
		participles: { present: ppr, past: { ms, fs, mp, fp } },
		tenses
	};
}
