// Site-wide constants: one place for the brand, the public URL and the links.
export const SITE = {
	name: 'conjugueur',
	url: 'https://conjugueur.robertovallado.dev',
	description:
		'Conjugaison de tous les verbes français, à tous les temps et à toutes les voix. Recherche instantanée par infinitif, par forme conjuguée ou même avec une faute.',
	repo: 'https://github.com/RobertoVallado/conjugueur'
} as const;

/** Absolute URL for a site path, with accents percent-encoded (/verbe/être → /verbe/%C3%AAtre). */
export const absolute = (path: string) => new URL(encodeURI(path), SITE.url).href;
