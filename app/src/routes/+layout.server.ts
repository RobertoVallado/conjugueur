import { serverData } from '#lib/server/data.js';
import type { LayoutServerLoad } from './$types';

// Every page is built ahead of time from Postgres; nothing queries it at request time.
export const prerender = true;

export const load: LayoutServerLoad = async () => {
	const { version } = await serverData();
	return { dataVersion: version };
};
