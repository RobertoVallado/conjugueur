import { describe, expect, it } from 'vitest';
import { decodeForms, norm, parseLine, soundKey, toDoc } from '../src/lib/data';
import { Dataset } from '../src/lib/dataset-core';
import { conjugate, hasPassive, isImpersonal, nominalForms } from '../src/lib/conjugate';
import { thousands } from '../src/lib/format';
import { FILTER_MAX, GROUP_IDS, groupIndex, parseGroup, shownVerbs } from '../src/lib/groups';
import { datasetText, docs } from './fixture';

describe('dataset encoding', () => {
	it('round-trips every verb exactly', () => {
		const decoded = datasetText.split('\n').map((l) => toDoc(parseLine(l)));
		expect(decoded).toHaveLength(docs.length);
		const bad = docs.filter((d, i) => {
			const { source: _s, ...a } = decoded[i];
			const { source: _t, ...b } = d;
			return JSON.stringify(sortKeys(a)) !== JSON.stringify(sortKeys(b));
		});
		expect(bad.map((d) => d.infinitive)).toEqual([]);
	});
});

describe('normalisation', () => {
	it('folds accents and ligatures like ext.f_norm', () => {
		expect(norm('Être')).toBe('etre');
		expect(norm('œuvrer')).toBe('oeuvrer');
		expect(norm('s’appeler')).toBe("s'appeler");
	});
	it('maps learner misspellings to the same sound key', () => {
		expect(soundKey(norm('apeller'))).toBe(soundKey(norm('appeler')));
		expect(soundKey(norm('manjer'))).toBe(soundKey(norm('manger')));
		expect(soundKey(norm('aquerir'))).toBe(soundKey(norm('acquérir')));
	});
});

describe('search', () => {
	const ds = new Dataset(datasetText);
	const top = (q: string) => ds.search(q).map((h) => h.infinitive + (h.match ? `(${h.match})` : ''));

	it('finds infinitives by prefix, accent-insensitive', async () => {
		expect(top('etre')[0]).toBe('être');
		expect(top('al')[0]).toBe('aller');
	});
	it('ignores a leading "se " or "s\'" (pronominal verbs)', () => {
		expect(top('se lever')[0]).toBe('lever');
		expect(top('Se  laver')[0]).toBe('laver');
		expect(top("s'habiller")[0]).toBe('habiller');
		expect(top('s’appeler')[0]).toBe('appeler');
		expect(top('s’')).toEqual([]);
		// verbs that start with "se" are still found
		expect(top('sembler')[0]).toBe('sembler');
		expect(top('se')[0]).toMatch(/^se/);
	});
	it('reverse-looks-up conjugated forms', async () => {
		await ds.buildFormIndex();
		expect(top('irions')[0]).toBe('aller(irions)');
		expect(top('lûmes')[0]).toBe('lire(lûmes)');
	});
	it('indexes every form of every verb under its normalized spelling', async () => {
		await ds.buildFormIndex();
		const missing: string[] = [];
		for (const v of ds.verbs)
			for (const f of decodeForms(v))
				if (f && !ds.verbsWithForm(f)!.includes(v.infinitive)) missing.push(`${v.infinitive}:${f}`);
		expect(missing.slice(0, 10)).toEqual([]);
	}, 60_000);
	it('fixes typical typos', () => {
		expect(top('apeller')[0]).toBe('appeler');
		expect(top('manjer')[0]).toBe('manger');
		expect(top('aquerir')[0]).toBe('acquérir');
	});
});

describe('conjugation engine', () => {
	const ds = new Dataset(datasetText);
	const aux = ds.aux();
	const forms = (inf: string, voice: 'active' | 'passive', set: 'simple' | 'compose') =>
		conjugate(ds.doc(inf)!, aux, voice, set)[0].tenses[0].rows.map((r) => `${r.p} ${r.f}`);

	it('builds compound tenses with avoir and être', () => {
		expect(forms('lire', 'active', 'compose')[0]).toBe('j’ ai lu');
		expect(forms('aller', 'active', 'compose')[3]).toBe('nous sommes allé(e)s');
	});
	it('builds the passive voice', () => {
		expect(forms('lire', 'passive', 'simple')[0]).toBe('je suis lu(e)');
		expect(forms('lire', 'passive', 'compose')[5]).toBe('ils (elles) ont été lu(e)s');
	});
});

describe('defective verbs', () => {
	const ds = new Dataset(datasetText);
	const aux = ds.aux();
	const names = (inf: string, set: 'simple' | 'compose') =>
		conjugate(ds.doc(inf)!, aux, 'active', set).flatMap((m) => m.tenses.map((t) => `${m.id}.${t.name}`));

	it('hides tenses with no forms', () => {
		expect(names('accroire', 'simple')).toEqual([]);
		expect(names('absoudre', 'simple')).not.toContain('indicatif.Passé simple');
		expect(names('absoudre', 'compose')).toContain('indicatif.Passé antérieur');
	});
});

describe('pronouns, persons and verb facts', () => {
	const ds = new Dataset(datasetText);
	const aux = ds.aux();
	const mood = (inf: string, id: string) =>
		conjugate(ds.doc(inf)!, aux, 'active', 'simple').find((m) => m.id === id)!.tenses[0].rows;

	it('elides je before a vowel or a silent h, not before an h aspiré', () => {
		expect(mood('aimer', 'indicatif')[0].p).toBe('j’');
		expect(mood('habiter', 'indicatif')[0].p).toBe('j’');
		expect(mood('hurler', 'indicatif')[0].p).toBe('je');
	});
	it('knows every h aspiré verb (Wiktionnaire), and still elides before an h muet', () => {
		for (const v of ['huer', 'hasarder', 'happer', 'handicaper', 'hocher', 'haranguer', 'hiérarchiser', 'houspiller', 'harnacher']) {
			expect(mood(v, 'indicatif')[0].p, v).toBe('je');
			expect(mood(v, 'subjonctif')[0].p, v).toBe('que je');
		}
		expect(mood('huer', 'indicatif')[0].f).toBe('hue');
		for (const v of ['habiter', 'hésiter', 'hériter', 'habiller', 'honorer', 'humilier']) {
			expect(mood(v, 'indicatif')[0].p, v).toBe('j’');
			expect(mood(v, 'subjonctif')[0].p, v).toBe('que j’');
		}
	});
	it('gives the imperative only tu, nous and vous', () => {
		expect(mood('finir', 'imperatif').map((r) => `${r.p} ${r.f}`)).toEqual(['(tu) finis', '(nous) finissons', '(vous) finissez']);
	});
	it('detects impersonal verbs and the passive', () => {
		expect(isImpersonal(ds.doc('falloir')!)).toBe(true);
		expect(isImpersonal(ds.doc('lire')!)).toBe(false);
		expect(hasPassive(ds.doc('lire')!)).toBe(true);
		expect(hasPassive(ds.doc('aller')!)).toBe(false);
	});
	it('offers the passive only to transitive verbs', () => {
		for (const v of ['sourire', 'dormir', 'nuire', 'bavarder', 'briller', 'être', 'falloir', 'pleuvoir', 'souvenir'])
			expect(hasPassive(ds.doc(v)!), v).toBe(false);
		// transitive verbs the transitive list missed keep it (data/build.py)
		for (const v of ['embrasser', 'imiter', 'décorer', 'financer', 'pleurer', 'manger', 'sortir'])
			expect(hasPassive(ds.doc(v)!), v).toBe(true);
	});
	it('builds the infinitive and participle cards', () => {
		const card = (inf: string, voice: 'active' | 'passive', set: 'simple' | 'compose') =>
			Object.fromEntries(nominalForms(ds.doc(inf)!, voice, set).map((r) => [r.p, r.f]));
		expect(card('lire', 'active', 'simple')['Gérondif présent']).toBe('en lisant');
		expect(card('aller', 'active', 'compose')['Infinitif passé']).toBe('être allé(e)');
		expect(card('lire', 'passive', 'compose')['Infinitif passé']).toBe('avoir été lu(e)');
	});
	it('gives avoir/être verbs both compound sets, être (intransitif) and avoir (transitif)', () => {
		const passeCompose = (inf: string) =>
			conjugate(ds.doc(inf)!, aux, 'active', 'compose')[0].tenses
				.filter((t) => t.name === 'Passé composé')
				.map((t) => [t.aux, t.rows[0].f]);
		expect(passeCompose('sortir')).toEqual([
			['être (intransitif)', 'suis sorti(e)'],
			['avoir (transitif)', 'ai sorti']
		]);
		expect(passeCompose('monter')).toEqual([
			['être (intransitif)', 'suis monté(e)'],
			['avoir (transitif)', 'ai monté']
		]);
		// single-auxiliary verbs keep one unlabelled set
		expect(passeCompose('aller')).toEqual([[undefined, 'suis allé(e)']]);
		expect(passeCompose('lire')).toEqual([[undefined, 'ai lu']]);
		// the simple tenses are not doubled
		expect(conjugate(ds.doc('sortir')!, aux, 'active', 'simple')[0].tenses.filter((t) => t.name === 'Présent')).toHaveLength(1);

		const card = Object.fromEntries(nominalForms(ds.doc('sortir')!, 'active', 'compose').map((r) => [r.p, r.f]));
		expect(card).toEqual({
			'Infinitif passé · être (intransitif)': 'être sorti(e)',
			'Participe passé composé · être (intransitif)': 'étant sorti(e)',
			'Gérondif passé · être (intransitif)': 'en étant sorti(e)',
			'Infinitif passé · avoir (transitif)': 'avoir sorti',
			'Participe passé composé · avoir (transitif)': 'ayant sorti',
			'Gérondif passé · avoir (transitif)': 'en ayant sorti'
		});
	});
});

describe('verb groups', () => {
	const ds = new Dataset(datasetText);
	it('lists every verb once, under its group and folded first letter', () => {
		const listed = GROUP_IDS.flatMap((g) => ds.group(g).flatMap(([, verbs]) => verbs));
		expect(listed.sort()).toEqual(docs.map((d) => d.infinitive).sort());
		const letters = ds.group(3).map(([l]) => l);
		expect(letters).toEqual([...letters].sort());
		const under = (g: 1 | 2 | 3, l: string) => ds.group(g).find(([x]) => x === l)![1];
		expect(under(3, 'e')).toContain('être');
		expect(under(3, 'e')).toContain('écrire');
	});
	it('builds the same index on the server (docs) as in the worker (dataset)', () => {
		expect(groupIndex(docs, 2)).toEqual(ds.group(2));
	});
	it('writes counts like fr-CA, without building an Intl formatter', () => {
		for (const n of [0, 7, 314, 7108, 1234567]) expect(thousands(n)).toBe(new Intl.NumberFormat('fr-CA').format(n));
	});
	it('accepts only 1, 2 and 3 as a group', () => {
		expect(parseGroup('2')).toBe(2);
		expect([parseGroup('4'), parseGroup('x'), parseGroup('')]).toEqual([null, null, null]);
	});
});

function sortKeys(v: unknown): unknown {
	if (Array.isArray(v)) return v.map(sortKeys);
	if (v && typeof v === 'object')
		return Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sortKeys(x)]));
	return v;
}

describe('dataset corrections (data/build.py)', () => {
	const doc = (inf: string) => docs.find((d) => d.infinitive === inf);
	it('drops entries that are not verbs', () => {
		for (const junk of ['uw', 'uwSe', 'voici', 'voilà', 'revoici', 'revoilà']) expect(doc(junk)).toBeUndefined();
	});
	it('drops misspelled duplicates, and the misspelling still finds the verb', () => {
		const ds = new Dataset(datasetText);
		for (const [bad, good] of [['débarasser', 'débarrasser'], ['conjuger', 'conjuguer'], ['reclamer', 'réclamer'], ['draîner', 'drainer'], ['hypotéquer', 'hypothéquer']]) {
			expect(doc(bad), bad).toBeUndefined();
			expect(doc(good), good).toBeDefined();
			expect(ds.search(bad)[0].infinitive, bad).toBe(good);
		}
	});
	it('puts haïr in the 2nd group', () => {
		expect(doc('haïr')!.group).toBe(2);
	});
	it('keeps one meaning of merged homonyms, with its own conjugation', () => {
		const ressortir = doc('ressortir')!;
		expect(ressortir.group).toBe(3);
		expect(ressortir.tenses.indicatif.present).toEqual(['ressors', 'ressors', 'ressort', 'ressortons', 'ressortez', 'ressortent']);
		const saillir = doc('saillir')!;
		expect(saillir.group).toBe(3);
		expect(saillir.tenses.indicatif.futur_simple![2]).toBe('saillera');
	});
	it('fixes the auxiliary and transitive lists', () => {
		expect(doc('advenir')!.auxiliary).toBe('être');
		expect(doc('éclore')!.auxiliary).toBe('être');
		expect(doc('lire')!.transitive).toBe(true);
		expect(doc('offrir')!.transitive).toBe(true);
	});
	it('does not mark verbs without a direct object as transitive', () => {
		for (const v of ['dormir', 'nuire', 'plaire', 'ressembler', 'rire', 'falloir', 'souvenir', 'évanouir'])
			expect(doc(v)!.transitive, v).toBe(false);
		// real transitive uses stay: habiter une maison, vieillir quelqu'un
		for (const v of ['habiter', 'vieillir', 'manger', 'lire']) expect(doc(v)!.transitive, v).toBe(true);
	});
});

describe('group lists', () => {
	it('show every verb of a letter, however many (1er groupe, D: 1,000+)', () => {
		const d = groupIndex(docs, 1).find(([l]) => l === 'd')![1];
		expect(d.length).toBeGreaterThan(FILTER_MAX);
		const shown = shownVerbs(d, false);
		expect(shown).toHaveLength(d.length);
		expect(shown).toContain('donner');
		expect(shown).toContain('durer');
	});
	it('cap only filter results', () => {
		expect(shownVerbs(groupIndex(docs, 1).flatMap(([, v]) => v), true)).toHaveLength(FILTER_MAX);
	});
});
