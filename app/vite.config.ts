import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Static files for GitHub Pages. 404.html is the app shell GitHub serves for any
			// unknown URL; the app then shows its own « introuvable » page.
			adapter: adapter({ fallback: '404.html' }),
			// Registered by the layout once the page is idle, not at startup (see +layout.svelte).
			serviceWorker: { register: false },
			// The dataset and sitemap are not linked from any page, so the crawler can't find them.
			prerender: { entries: ['*', '/data/dataset.txt', '/sitemap.xml'] }
		})
	]
});
