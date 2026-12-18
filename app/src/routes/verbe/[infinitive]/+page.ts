import { browser } from '$app/env';
import { error } from '@sveltejs/kit';
import { getVerb, isReady } from '#lib/dataset.js';
import type { VerbPage } from '#lib/types.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }): Promise<VerbPage> => {
	const inf = params.infinitive;
	const notFound = () => error(404, `Verbe introuvable : « ${inf} »`);

	// In the browser, once the worker has the dataset: no network, ~1 ms.
	if (browser && isReady()) return (await getVerb(inf)) ?? notFound();

	// Server render, or the first page before the dataset arrives. During
	// hydration SvelteKit replays this response from the HTML, so it costs nothing.
	const res = await fetch(`/data/verbe/${encodeURIComponent(inf)}.json`);
	if (!res.ok) notFound();
	return res.json();
};
