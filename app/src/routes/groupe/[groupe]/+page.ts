import { error } from '@sveltejs/kit';
import { getGroup, loadData } from '#lib/dataset.js';
import { parseGroup } from '#lib/groups.js';
import type { GroupIndex } from '#lib/types.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
	const group = parseGroup(params.groupe);
	if (!group) error(404, `Groupe introuvable : « ${params.groupe} »`);
	const index = await loadData<GroupIndex>(fetch, `/data/groupe/${group}.json`, () => getGroup(group));
	return { group, index: index ?? error(404, 'Groupe introuvable') };
};
