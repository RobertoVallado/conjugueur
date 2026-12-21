<script lang="ts">
	import { ordinal } from '#lib/conjugate.js';
	import { GROUP_IDS, GROUPS } from '#lib/groups.js';
	import { thousands } from '#lib/format.js';
	import Seo from '#lib/Seo.svelte';
	import Typewriter from '#lib/Typewriter.svelte';
	import { absolute, SITE } from '#lib/site.js';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();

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

<section class="flex flex-col gap-3">
	<h2 class="m-0 text-sm font-semibold text-muted">Groupes de verbes</h2>
	<ul class="card-grid m-0 list-none p-0">
		{#each GROUP_IDS as g (g)}
			<li>
				<a
					href="/groupe/{g}"
					class="flex h-full flex-col gap-1.5 rounded-[14px] border border-line bg-white px-5 py-4 text-ink no-underline hover:border-accent"
				>
					<span class="flex items-baseline justify-between gap-3">
						<span class="font-display text-2xl font-semibold">{g}<sup>{ordinal(g)}</sup> groupe</span>
						<span class="text-sm text-muted">{thousands(data.stats[`g${g}`])} verbes</span>
					</span>
					<span class="text-[15px] text-ink-soft">{GROUPS[g].rule}</span>
					<span class="text-sm text-muted" lang="fr"><i>{GROUPS[g].examples.join(', ')}…</i></span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<p class="text-sm text-muted">
	{thousands(data.stats.verbs)} verbes — source : Lefff 3.4.0 (données brutes, avant nettoyage).
</p>
