import { serverData } from '#lib/server/data.js';
import type { RequestHandler } from './$types';

// The whole dataset for the browser. Prerendered to a static file; the browser
// requests it as /data/dataset.txt?v=<version>, so it can be cached for a year.
export const prerender = true;

export const GET: RequestHandler = async () => {
	const { text } = await serverData();
	return new Response(text, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=31536000, immutable'
		}
	});
};
