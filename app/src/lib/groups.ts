// The three verb groups: what defines each one, for the home page and /groupe/[n].
// Endings use a non-breaking hyphen (U+2011) so « ‑issons » never wraps mid-word.
import { norm } from './data';
import type { GroupIndex, VerbDoc } from './types';

export type Group = VerbDoc['group'];

export const GROUPS: Record<Group, { rule: string; detail: string; examples: string[] }> = {
	1: {
		rule: 'Infinitif en ‑er',
		detail: 'Le groupe le plus régulier : une fois parler appris, on les conjugue presque tous (sauf aller).',
		examples: ['parler', 'aimer', 'manger']
	},
	2: {
		rule: 'Infinitif en ‑ir, « nous » en ‑issons',
		detail: 'Réguliers aussi : finir → nous finissons, finissant.',
		examples: ['finir', 'choisir', 'réussir']
	},
	3: {
		rule: 'Tous les autres',
		detail: 'Les irréguliers : ‑ir (partir), ‑oir (voir), ‑re (prendre), et aller. Les plus utiles à apprendre.',
		examples: ['être', 'faire', 'prendre']
	}
};

export const GROUP_IDS = [1, 2, 3] as const;

/** Route entries for the prerendered /groupe/[groupe] pages and their data. */
export const groupEntries = () => GROUP_IDS.map((g) => ({ groupe: String(g) }));

/** "1" → 1; anything else → null. */
export function parseGroup(s: string): Group | null {
	const g = Number(s);
	return g === 1 || g === 2 || g === 3 ? g : null;
}

/**
 * One group's infinitives by first letter, accents folded (être under E, œuvrer
 * under O). Input order is kept within a letter, so pass the verbs sorted.
 * Built once, where the data lives (worker or build), so the page only draws it.
 */
export function groupIndex(verbs: Iterable<{ infinitive: string; group: number }>, g: Group): GroupIndex {
	const byLetter = new Map<string, string[]>();
	for (const v of verbs) {
		if (v.group !== g) continue;
		const l = norm(v.infinitive)[0];
		(byLetter.get(l) ?? byLetter.set(l, []).get(l)!).push(v.infinitive);
	}
	return [...byLetter].sort(([a], [b]) => (a < b ? -1 : 1));
}

/** A filter as short as "e" matches almost the whole group: at most this many results are drawn. */
export const FILTER_MAX = 500;

/** The verbs to draw: filter results are capped, a letter or a whole group never is. */
export const shownVerbs = (list: string[], filtered: boolean) => (filtered ? list.slice(0, FILTER_MAX) : list);
