import type { AuxDocs, Forms, MoodBlock, TenseSet, TenseTable, VerbDoc, Voice } from './types';

// Simple tenses come from raw_verbs; compound and passive forms are generated
// here from avoir/être.
const MOODS = [
	{
		key: 'indicatif',
		name: 'Indicatif',
		ink: '#2B4CC2',
		tint: '#EEF1FD',
		note: 'les faits, ce qui est certain',
		tenses: [
			['present', 'Présent', 'Passé composé'],
			['imparfait', 'Imparfait', 'Plus-que-parfait'],
			['passe_simple', 'Passé simple', 'Passé antérieur'],
			['futur_simple', 'Futur simple', 'Futur antérieur']
		]
	},
	{
		key: 'subjonctif',
		name: 'Subjonctif',
		ink: '#0E6E66',
		tint: '#E5F4F2',
		note: 'le souhait, le doute, l’émotion',
		tenses: [
			['present', 'Présent', 'Passé'],
			['imparfait', 'Imparfait', 'Plus-que-parfait']
		]
	},
	{
		key: 'conditionnel',
		name: 'Conditionnel',
		ink: '#A3470A',
		tint: '#FDF0E3',
		note: 'l’hypothèse, la politesse',
		tenses: [['present', 'Présent', 'Passé']]
	},
	{
		key: 'imperatif',
		name: 'Impératif',
		ink: '#A3195B',
		tint: '#FCEAF2',
		note: 'l’ordre, le conseil',
		tenses: [['present', 'Présent', 'Passé']]
	}
] as const;

export const MOOD_LABELS: Record<string, string> = Object.fromEntries(
	MOODS.map((m) => [m.key, m.name])
);
/** Simple-tense names by key ("passe_simple" → "passé simple"), taken from MOODS. */
export const TENSE_LABELS: Record<string, string> = Object.fromEntries(
	MOODS.flatMap((m) => m.tenses.map(([key, name]) => [key, name.toLowerCase()]))
);
export const PERSON_LABELS = ['1s', '2s', '3s', '1p', '2p', '3p'];

const PERSONAL = ['je', 'tu', 'il (elle)', 'nous', 'vous', 'ils (elles)'];
const PRON: Record<string, string[]> = {
	indicatif: PERSONAL,
	conditionnel: PERSONAL,
	subjonctif: ['que je', 'que tu', 'qu’il (elle)', 'que nous', 'que vous', 'qu’ils (elles)'],
	imperatif: ['', '(tu)', '', '(nous)', '(vous)', '']
};
const PERSONS: Record<string, number[]> = { imperatif: [1, 3, 4] };
const ALL = [0, 1, 2, 3, 4, 5];

// Verbs with an h aspiré: no elision (je hurle, que je hue). Every other h- verb
// elides (j'habite, j'hésite). From Wiktionnaire's "Termes en français à h aspiré"
// for the dataset's 137 h- verbs, plus hiérarchiser (as hiérarchie) and habler (= hâbler).
// handicaper is listed both ways; it takes the standard h aspiré.
const H_ASPIRE = new Set([
	'habler', 'hacher', 'hachurer', 'haler', 'haleter', 'hancher', 'handicaper', 'hannetonner', 'hanter',
	'happer', 'haranguer', 'harasser', 'harceler', 'harder', 'harnacher', 'harper', 'harponner', 'hasarder',
	'haubaner', 'hausser', 'haver', 'haïr', 'hennir', 'hercher', 'herscher', 'herser', 'heurter', 'hisser',
	'hiérarchiser', 'hocher', 'hongrer', 'hongroyer', 'honnir', 'hoqueter', 'hotter', 'houblonner', 'houer',
	'houillifier', 'houpper', 'hourder', 'houspiller', 'housser', 'houssiner', 'hucher', 'huer', 'hululer',
	'humer', 'hurler', 'hâler', 'hâter', 'héler', 'hérisser', 'hérissonner'
]);

function elides(form: string, infinitive: string): boolean {
	if (/^[aeiouyàâäéèêëîïôöùûüœæ]/i.test(form)) return true;
	return /^h/i.test(form) && !H_ASPIRE.has(infinitive);
}

type Aux = 'avoir' | 'être';
/** The auxiliaries of the active compound tenses: avoir/être verbs get both (je suis sorti, j'ai sorti le chien). */
const auxesOf = (doc: VerbDoc): Aux[] =>
	doc.auxiliary === 'avoir/être' ? ['être', 'avoir'] : [doc.auxiliary === 'être' ? 'être' : 'avoir'];
/** How a verb with both auxiliaries labels each set. */
const AUX_USE: Record<Aux, string> = { être: 'être (intransitif)', avoir: 'avoir (transitif)' };

/** Passive needs a direct object and a past participle; être verbs (aller, venir…) are intransitive. See D1. */
export const hasPassive = (doc: VerbDoc) => doc.transitive && !!doc.participles.past?.ms && doc.auxiliary !== 'être';

/** Past participle with (e)/(e)s agreement, as in the design: lu(e), lu(e)s. */
function agreed(doc: VerbDoc, plural: boolean): string | null {
	const ms = doc.participles.past?.ms;
	if (!ms) return null;
	if (!plural) return `${ms}(e)`;
	return ms.endsWith('s') ? `${ms}(es)` : `${ms}(e)s`;
}

const isPlural = (p: number) => p >= 3;

function formsFor(doc: VerbDoc, aux: AuxDocs, mood: string, tense: string, voice: Voice, set: TenseSet, activeAux: Aux): Forms {
	const simple = doc.tenses[mood]?.[tense] ?? null;
	// Persons the verb has at all (impersonal verbs: 3s only). A missing tense
	// (defective verbs) falls back to the indicative present.
	const mask = simple ?? doc.tenses.indicatif?.present ?? ALL.map(() => '');
	const ms = doc.participles.past?.ms ?? null;

	if (voice === 'active' && set === 'simple') return simple ?? ALL.map(() => null);

	return ALL.map((p) => {
		if (mask[p] == null) return null;
		if (voice === 'active') {
			// compound: avoir/être + past participle
			const a = (activeAux === 'être' ? aux.etre : aux.avoir).tenses[mood]?.[tense]?.[p];
			if (!a || !ms) return null;
			return `${a} ${activeAux === 'être' ? agreed(doc, isPlural(p)) : ms}`;
		}
		// passive: être + pp, or avoir + été + pp
		const pp = agreed(doc, isPlural(p));
		const a = (set === 'simple' ? aux.etre : aux.avoir).tenses[mood]?.[tense]?.[p];
		if (!a || !pp) return null;
		return set === 'simple' ? `${a} ${pp}` : `${a} été ${pp}`;
	});
}

export function conjugate(doc: VerbDoc, aux: AuxDocs, voice: Voice, set: TenseSet): MoodBlock[] {
	// Only the active compound tenses depend on the verb's own auxiliary.
	const auxes = voice === 'active' && set === 'compose' ? auxesOf(doc) : auxesOf(doc).slice(0, 1);
	const both = auxes.length > 1;
	return MOODS.map((m) => ({
		id: m.key,
		name: m.name,
		note: m.note,
		ink: m.ink,
		tint: m.tint,
		tenses: m.tenses
			.filter(([t]) => m.key in doc.tenses && t in doc.tenses[m.key])
			.flatMap(([t, simpleName, compoundName]) =>
				auxes.map((a): TenseTable => {
					const forms = formsFor(doc, aux, m.key, t, voice, set, a);
					return {
						key: both ? `${m.key}.${t}.${a}` : `${m.key}.${t}`,
						name: set === 'simple' ? simpleName : compoundName,
						...(both && { aux: AUX_USE[a] }),
						rows: (PERSONS[m.key] ?? ALL).map((i) => {
							let p = PRON[m.key][i];
							const f = forms[i];
							if (/je$/.test(p) && f && elides(f, doc.infinitive)) p = p.replace(/je$/, 'j’');
							return { p, f };
						})
					};
				})
			)
			// Defective verbs: hide a tense with no form at all (absoudre has no passé
			// simple, but its passé antérieur still shows in the compound view).
			.filter((t) => t.rows.some((r) => r.f))
	}));
}

/** The "Infinitif & participes" cards, by voice and tense set. */
export function nominalForms(doc: VerbDoc, voice: Voice, set: TenseSet): { p: string; f: string }[] {
	const ppr = doc.participles.present;
	const pp = doc.participles.past;
	const ms = pp?.ms ?? null;
	const sg = agreed(doc, false);
	const auxes = auxesOf(doc);
	const compound = auxes.flatMap((a): [string, string | null][] => {
		const pp = a === 'avoir' ? ms : sg;
		const ing = a === 'avoir' ? 'ayant' : 'étant';
		const tag = auxes.length > 1 ? ` · ${AUX_USE[a]}` : '';
		return [
			[`Infinitif passé${tag}`, pp && `${a} ${pp}`],
			[`Participe passé composé${tag}`, pp && `${ing} ${pp}`],
			[`Gérondif passé${tag}`, pp && `en ${ing} ${pp}`]
		];
	});
	const rows: [string, string | null][] =
		voice === 'active'
			? set === 'simple'
				? [
						['Infinitif présent', doc.infinitive],
						['Participe présent', ppr],
						['Participe passé', ms ? [pp?.ms, pp?.fs, pp?.mp, pp?.fp].filter(Boolean).join(', ') : null],
						['Gérondif présent', ppr && `en ${ppr}`]
					]
				: compound
			: set === 'simple'
				? [
						['Infinitif présent', sg && `être ${sg}`],
						['Participe présent', sg && `étant ${sg}`],
						['Participe passé', sg],
						['Gérondif présent', sg && `en étant ${sg}`]
					]
				: [
						['Infinitif passé', sg && `avoir été ${sg}`],
						['Participe passé composé', sg && `ayant été ${sg}`],
						['Gérondif passé', sg && `en ayant été ${sg}`]
					];
	return rows.map(([p, f]) => ({ p, f: f ?? '—' }));
}

/** Ordinal suffix for a verb group: 1er, 2e, 3e. */
export const ordinal = (group: number) => (group === 1 ? 'er' : 'e');

/** Impersonal if the indicative present has no 1st/2nd person (falloir; pleuvoir keeps a figurative "pleuvent"). */
export function isImpersonal(doc: VerbDoc): boolean {
	const pr = doc.tenses.indicatif?.present;
	return !!pr && pr[2] != null && [0, 1, 3, 4].every((i) => pr[i] == null);
}
