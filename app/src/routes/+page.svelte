<script lang="ts">
	import Seo from '#lib/Seo.svelte';
	import Typewriter from '#lib/Typewriter.svelte';
	import { absolute, SITE } from '#lib/site.js';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const fmt = new Intl.NumberFormat('fr-CA');

	// The heading types common verbs (same effect as robertovallado.dev). Plain
	// strings: no data or network needed. "un verbe" is in the prerendered HTML.
	const TYPED = ['un verbe', 'être', 'avoir', 'aller', 'faire', 'prendre', 'finir', 'pouvoir', 'venir', 'savoir', 'vouloir'];
</script>

<Seo
	title={SITE.name}
	description={SITE.description}
	path="/"
	jsonLd={{
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		name: SITE.name,
		url: absolute('/'),
		inLanguage: 'fr',
		description: SITE.description
	}}
/>

<section class="flex flex-col gap-3">
	<p class="eyebrow"><b class="font-bold text-ink">Conjugaison</b> française</p>
	<h1 class="m-0 font-display text-6xl leading-none tracking-[-0.03em]">
		Conjuguez
		<!-- Own line on phones, so the heading never re-wraps while it types. -->
		<span class="block whitespace-nowrap text-accent sm:inline"><Typewriter words={TYPED} label="un verbe" /></span>
	</h1>
	<p class="m-0 text-[17px] text-ink-soft">
		Tapez un infinitif ou une forme conjuguée (<i>irions</i>, <i>lûmes</i>…) dans la barre de recherche.
	</p>
</section>

<section class="flex flex-col gap-3">
	<h2 class="m-0 text-sm font-semibold text-muted">Verbes essentiels</h2>
	<ul class="m-0 flex list-none flex-wrap gap-2 p-0">
		{#each data.essentiels as v (v)}
			<li>
				<a
					href="/verbe/{v}"
					class="inline-block rounded-full border border-line bg-white px-4 py-2 font-semibold text-ink no-underline hover:border-accent hover:text-accent"
					lang="fr">{v}</a
				>
			</li>
		{/each}
	</ul>
</section>

<p class="text-sm text-muted">
	{fmt.format(data.stats.verbs)} verbes · {fmt.format(data.stats.g1)} du 1er groupe ·
	{fmt.format(data.stats.g2)} du 2e · {fmt.format(data.stats.g3)} du 3e — source : Lefff 3.4.0
	(données brutes, avant nettoyage).
</p>
