import { error, json } from '@sveltejs/kit';
import { groupEntries, groupIndex, parseGroup } from '#lib/groups.js';
import { serverData } from '#lib/server/data.js';
import type { EntryGenerator, RequestHandler } from './$types';

// One group's infinitives by letter. Only used to render /groupe/[n] on the server
// (first visit, search engines); in the browser the page asks the local dataset.
export const prerender = true;

export const entries: EntryGenerator = groupEntries;

export const GET: RequestHandler = async ({ params }) => {
	const g = parseGroup(params.groupe);
	if (!g) error(404, 'Groupe introuvable');
	const { docs } = await serverData();
	return json(groupIndex(docs.values(), g));
};
