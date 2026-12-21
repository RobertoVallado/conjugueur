import { browser } from '$app/env';
import { error } from '@sveltejs/kit';
import { getGroup, isReady } from '#lib/dataset.js';
import { parseGroup } from '#lib/groups.js';
import type { GroupIndex } from '#lib/types.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
	const group = parseGroup(params.groupe);
	if (!group) error(404, `Groupe introuvable : « ${params.groupe} »`);

	// In the browser, once the worker has the dataset: names only, no network.
	if (browser && isReady()) return { group, index: await getGroup(group) };

	// Server render, or a first visit before the dataset arrives (replayed from the HTML).
	const res = await fetch(`/data/groupe/${group}.json`);
	if (!res.ok) error(res.status, 'Groupe introuvable');
	return { group, index: (await res.json()) as GroupIndex };
};
