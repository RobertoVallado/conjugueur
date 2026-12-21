import { serverData } from '#lib/server/data.js';
import type { EntryGenerator } from './$types';

// Prerender every verb page. There is deliberately no server `load` here:
// the universal load in +page.ts reads the dataset already in the browser.
export const prerender = true;

export const entries: EntryGenerator = async () => {
	const { docs } = await serverData();
	return [...docs.keys()].map((infinitive) => ({ infinitive }));
};
