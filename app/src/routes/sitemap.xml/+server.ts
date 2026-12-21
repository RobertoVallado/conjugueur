import { serverData } from '#lib/server/data.js';
import { GROUP_IDS } from '#lib/groups.js';
import { absolute } from '#lib/site.js';
import type { RequestHandler } from './$types';

// Every page, for search engines: home, the 3 groups and every verb. Well under the 50,000 limit.
export const prerender = true;

export const GET: RequestHandler = async () => {
	const { docs } = await serverData();
	const urls = ['/', ...GROUP_IDS.map((g) => `/groupe/${g}`), ...[...docs.keys()].map((inf) => `/verbe/${inf}`)]
		.map((p) => `<url><loc>${absolute(p).replace(/&/g, '&amp;')}</loc></url>`)
		.join('\n');
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
		{ headers: { 'content-type': 'application/xml; charset=utf-8' } }
	);
};
