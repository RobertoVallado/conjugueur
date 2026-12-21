import { error } from '@sveltejs/kit';
import { getVerb, loadData } from '#lib/dataset.js';
import type { VerbPage } from '#lib/types.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }): Promise<VerbPage> => {
	const inf = params.infinitive;
	const page = await loadData(fetch, `/data/verbe/${encodeURIComponent(inf)}.json`, () => getVerb(inf));
	return page ?? error(404, `Verbe introuvable : « ${inf} »`);
};
