import { serverData } from '#lib/server/data.js';
import type { RequestHandler } from './$types';

// The whole dataset for the browser, prerendered to a static file. The browser
// requests it as /data/dataset.txt?v=<build version>; the service worker keeps it.
export const prerender = true;

export const GET: RequestHandler = async () => {
	const { text } = await serverData();
	return new Response(text);
};
