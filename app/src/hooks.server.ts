import { building, dev } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';

// In production every real verb is a prerendered file, served before this hook
// runs. A verb URL that reaches the app is therefore unknown: answer 404 at once
// instead of rendering, so the running site never needs Postgres.
const NOT_FOUND = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Verbe introuvable | conjugueur</title>
<body style="font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem">
<h1>Verbe introuvable</h1><p>Ce verbe n’est pas dans le dictionnaire. <a href="/">Retour à la recherche</a></p></body></html>`;

export const handle: Handle = async ({ event, resolve }) => {
	if (!building && !dev && /^\/(data\/)?verbe\//.test(event.url.pathname)) {
		return new Response(NOT_FOUND, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
	}
	return resolve(event);
};
