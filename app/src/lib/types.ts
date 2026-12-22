export type Forms = (string | null)[];

export interface VerbDoc {
	infinitive: string;
	group: 1 | 2 | 3;
	auxiliary: 'avoir' | 'être' | 'avoir/être';
	transitive: boolean;
	source: string;
	participles: {
		present: string | null;
		past: { ms: string | null; fs: string | null; mp: string | null; fp: string | null } | null;
	};
	tenses: Record<string, Record<string, Forms | null>>;
}

export type Voice = 'active' | 'passive';
export type TenseSet = 'simple' | 'compose';

export interface TenseTable {
	key: string;
	name: string;
	/** Which auxiliary, for verbs that take both: "être (intransitif)". */
	aux?: string;
	rows: { p: string; f: string | null }[];
}

export interface MoodBlock {
	id: string;
	name: string;
	note: string;
	ink: string;
	tint: string;
	tenses: TenseTable[];
}

/** The two auxiliaries every compound and passive form is built from. */
export interface AuxDocs {
	avoir: VerbDoc;
	etre: VerbDoc;
}

/** What a verb page needs: the verb plus the auxiliaries. */
export interface VerbPage {
	verb: VerbDoc;
	aux: AuxDocs;
}

/** A group's infinitives by first letter (accents folded), alphabetical: [["a", [...]], ...]. */
export type GroupIndex = [letter: string, verbs: string[]][];

export interface SearchHit {
	infinitive: string;
	group: VerbDoc['group'];
	auxiliary: VerbDoc['auxiliary'];
	match: string | null; // the conjugated form typed, when the hit came from a form
	where: string | null; // e.g. "indicatif · imparfait · 1p"
}
