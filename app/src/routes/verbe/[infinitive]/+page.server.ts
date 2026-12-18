import { serverData } from '#lib/server/data.js';
import type { EntryGenerator } from './$types';

// Prerender all 7,826 verb pages. There is deliberately no server `load` here:
// the universal load in +page.ts reads the dataset already in the browser.
export const prerender = true;

export const entries: EntryGenerator = async () => {
	const { docs } = await serverData();
	return [...docs.keys()].map((infinitive) => ({ infinitive }));
};
