// Offline cache. Every file of a build is fixed for that build, so there is one cache
// per build version: answer from it first, fill it as pages are visited, and drop it
// when a newer build's worker takes over. Return visits make no network requests.
import { dev, version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';
import { DATASET_URL } from '../lib/dataset-url';

const CACHE = `conjugueur-${version}`;

// Kept at install, so the next visit works even offline: the app code, the static files,
// the home page, the app shell for every other page, and the dataset. Fonts are left out:
// a page fetches only the subsets it uses, and those are kept on first use.
const PRECACHE = [
	...immutable.map((f) => f.path).filter((p) => !p.endsWith('.woff2')),
	...assets.map((f) => f.path).filter((p) => /\.(svg|png)$/.test(p) && !p.endsWith('og.png')), // not CNAME, robots.txt, the share image
	'/',
	'/404.html',
	DATASET_URL
];

// SvelteKit reads this to notice a new deploy: always ask the network.
const NEVER_CACHED = '/_app/version.json';

self.addEventListener('install', (e) => {
	if (!dev) e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (e) => {
	e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
});

self.addEventListener('fetch', (e) => {
	const url = new URL(e.request.url);
	if (dev || e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === NEVER_CACHED) return;
	e.respondWith(respond(e.request));
});

async function respond(request: Request): Promise<Response> {
	const cache = await caches.open(CACHE);
	const navigate = request.mode === 'navigate';
	// Pages are static: ?voix=…&temps=… only changes what the page shows, not the file.
	const hit = await cache.match(request, { ignoreSearch: navigate });
	if (hit) return hit;
	try {
		const res = await fetch(request);
		if (res.ok && !res.redirected) cache.put(request, res.clone());
		return res;
	} catch (err) {
		// Offline, page never visited: the app shell renders it from the cached dataset.
		const shell = navigate && (await cache.match('/404.html'));
		if (shell) return shell;
		throw err;
	}
}
