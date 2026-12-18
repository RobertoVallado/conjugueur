import { serverData } from '#lib/server/data.js';
import { absolute } from '#lib/site.js';
import type { RequestHandler } from './$types';

// Every verb page, for search engines. 7,826 URLs: well under the 50,000 limit.
export const prerender = true;

export const GET: RequestHandler = async () => {
	const { docs } = await serverData();
	const urls = ['/', ...[...docs.keys()].map((inf) => `/verbe/${inf}`)]
		.map((p) => `<url><loc>${absolute(p).replace(/&/g, '&amp;')}</loc></url>`)
		.join('\n');
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
		{ headers: { 'content-type': 'application/xml; charset=utf-8' } }
	);
};
