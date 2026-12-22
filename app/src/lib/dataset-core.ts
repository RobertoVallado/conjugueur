// The dataset engine: parse, decode, search. Pure code with no DOM, so it runs
// in the Web Worker (dataset.worker.ts) and in tests.
import { norm, parseLine, PARTICIPLES, SLOTS, soundKey, toDoc, type VerbEntry } from './data';
import { MOOD_LABELS, PERSON_LABELS, TENSE_LABELS } from './conjugate';
import { groupIndex, type Group } from './groups';
import type { AuxDocs, GroupIndex, SearchHit, VerbDoc } from './types';

export class Dataset {
	readonly verbs: VerbEntry[];
	private byInf: Map<string, number>;
	private docCache = new Map<string, VerbDoc>();
	private forms: Map<string, { form: string; refs: number | number[] }> | null = null;
	private formsBuilding: Promise<void> | null = null;

	constructor(text: string) {
		this.verbs = text.split('\n').map(parseLine);
		this.byInf = new Map(this.verbs.map((v, i) => [v.infinitive, i]));
	}

	doc(infinitive: string): VerbDoc | null {
		let d = this.docCache.get(infinitive);
		if (!d) {
			const i = this.byInf.get(infinitive);
			if (i === undefined) return null;
			d = toDoc(this.verbs[i]);
			this.docCache.set(infinitive, d);
		}
		return d;
	}

	/** One group's infinitives by letter, for /groupe/[n]. */
	group(g: Group): GroupIndex {
		return groupIndex(this.verbs, g);
	}

	/** avoir and être, which build every compound and passive form. */
	aux(): AuxDocs {
		return { avoir: this.doc('avoir')!, etre: this.doc('être')! };
	}

	/**
	 * Reverse index of every conjugated form: normalized form → form + refs
	 * (verb × 64 + slot). Built in chunks so queries can interleave.
	 *
	 * Hot path (~290k distinct forms), so it avoids the general helpers:
	 * a form is the infinitive's first (length − drop) characters plus a suffix,
	 * and accent folding works character by character, so the normalized form is
	 * the normalized stem plus the normalized suffix. Most forms have one verb,
	 * so refs is a plain number until a second verb appears.
	 */
	buildFormIndex(chunk = 150): Promise<void> {
		return (this.formsBuilding ??= new Promise((done) => {
			const index = new Map<string, { form: string; refs: number | number[] }>();
			let v = 0;
			const step = () => {
				const end = Math.min(v + chunk, this.verbs.length);
				for (; v < end; v++) {
					const e = this.verbs[v];
					const inf = e.infinitive;
					const sameLength = e.key.length === inf.length; // no œ/æ expansion
					const parts = e.packed.split(' ');
					for (let slot = 0; slot < parts.length; slot++) {
						const s = parts[slot];
						if (s === '-') continue;
						let form: string, key: string;
						if (s === '=') {
							form = inf;
							key = e.key;
						} else {
							let i = 0, drop = 0;
							while (i < s.length && s.charCodeAt(i) >= 48 && s.charCodeAt(i) <= 57) drop = drop * 10 + s.charCodeAt(i++) - 48;
							const suffix = s.slice(i);
							const keep = inf.length - drop;
							form = inf.slice(0, keep) + suffix;
							key = sameLength ? e.key.slice(0, keep) + norm(suffix) : norm(form);
						}
						const ref = v * 64 + slot;
						const hit = index.get(key);
						if (!hit) index.set(key, { form, refs: ref });
						else if (typeof hit.refs === 'number') hit.refs = [hit.refs, ref];
						else hit.refs.push(ref);
					}
				}
				if (v < this.verbs.length) setTimeout(step, 0);
				else {
					this.forms = index;
					done();
				}
			};
			step();
		}));
	}

	/** Exact reverse lookup: which verbs have this form? (normalized; null until indexed) */
	verbsWithForm(q: string): string[] | null {
		if (!this.forms) return null;
		const f = this.forms.get(norm(q));
		if (!f) return [];
		const refs = typeof f.refs === 'number' ? [f.refs] : f.refs;
		return [...new Set(refs.map((r) => this.verbs[Math.floor(r / 64)].infinitive))];
	}

	search(q: string, limit = 8): SearchHit[] {
		// "se lever", "s'habiller" (norm folds ’ to '): look up the verb itself.
		const n = norm(q).replace(/^(?:se\s+|s')/, '');
		if (!n) return [];
		const hits: SearchHit[] = [];
		const seen = new Set<string>();
		const push = (v: VerbEntry, match: string | null = null, where: string | null = null) => {
			const id = v.infinitive + (match ?? '');
			if (seen.has(id) || hits.length >= limit) return;
			seen.add(id);
			hits.push({ infinitive: v.infinitive, group: v.group, auxiliary: v.auxiliary, match, where });
		};

		// 1. exact infinitive, 2. conjugated form, 3. infinitive prefix (shortest first),
		// 4. sound-alike spelling, 5. edit distance
		const exact = this.verbs.filter((v) => v.key === n);
		exact.forEach((v) => push(v));

		const f = this.forms?.get(n);
		if (f) {
			// group slots by verb: "lis" → lire (ind. présent 1s, 2s; impératif 2s)
			const byVerb = new Map<number, number[]>();
			for (const r of typeof f.refs === 'number' ? [f.refs] : f.refs) {
				const v = Math.floor(r / 64);
				(byVerb.get(v) ?? byVerb.set(v, []).get(v)!).push(r % 64);
			}
			for (const [v, slots] of byVerb) push(this.verbs[v], f.form, describe(slots[0]));
		}

		if (hits.length < limit) {
			this.verbs
				.filter((v) => v.key.startsWith(n) && v.key !== n)
				.sort((a, b) => a.key.length - b.key.length || a.key.localeCompare(b.key))
				.slice(0, limit)
				.forEach((v) => push(v));
		}

		if (hits.length < limit && n.length >= 3) {
			const sk = soundKey(n);
			this.verbs.filter((v) => v.sound === sk).forEach((v) => push(v));
		}

		if (hits.length < limit && n.length >= 3) {
			const max = n.length <= 4 ? 1 : 2;
			const sk = soundKey(n);
			// Learners rarely get the first sound wrong: only compare verbs that share it.
			this.verbs
				.filter((v) => (v.key[0] === n[0] || v.sound[0] === sk[0]) && Math.abs(v.key.length - n.length) <= max)
				.map((v) => ({ v, d: distance(n, v.key, max) }))
				.filter((x) => x.d <= max)
				.sort((a, b) => a.d - b.d || shared(b.v.key, n) - shared(a.v.key, n) || a.v.key.length - b.v.key.length)
				.forEach((x) => push(x.v));
		}
		return hits;
	}
}

function describe(slot: number): string {
	if (slot >= 48) return PARTICIPLES[slot - 48];
	const [mood, tense] = SLOTS[Math.floor(slot / 6)];
	return `${MOOD_LABELS[mood].toLowerCase()} ${TENSE_LABELS[tense]} · ${PERSON_LABELS[slot % 6]}`;
}

/** Length of the common prefix: on a tie, "manjer" prefers manger over caner. */
function shared(a: string, b: string): number {
	let i = 0;
	while (i < a.length && i < b.length && a[i] === b[i]) i++;
	return i;
}

/** Optimal string alignment distance, giving up early past `max`. */
function distance(a: string, b: string, max: number): number {
	const m = a.length, n = b.length;
	let prev2: number[] = [], prev = Array.from({ length: n + 1 }, (_, j) => j);
	for (let i = 1; i <= m; i++) {
		const cur = [i];
		let best = i;
		for (let j = 1; j <= n; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
			cur.push(d);
			if (d < best) best = d;
		}
		if (best > max) return 99;
		prev2 = prev;
		prev = cur;
	}
	return prev[n];
}
