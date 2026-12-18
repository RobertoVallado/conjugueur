import { error, json } from '@sveltejs/kit';
import { serverData } from '#lib/server/data.js';
import type { VerbPage } from '#lib/types.js';
import type { RequestHandler } from './$types';

// One verb plus the two auxiliaries. Only used to render a verb page on the
// server (first visit, search engines); in the browser the page reads the local dataset.
export const prerender = true;

export const GET: RequestHandler = async ({ params }) => {
	const { docs, aux } = await serverData();
	const verb = docs.get(params.infinitive);
	if (!verb) error(404, 'Verbe introuvable');
	return json({ verb, aux } satisfies VerbPage);
};
