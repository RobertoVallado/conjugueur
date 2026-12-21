<script lang="ts">
	import { ordinal } from '#lib/conjugate.js';
	import { norm } from '#lib/data.js';
	import { GROUP_IDS, GROUPS } from '#lib/groups.js';
	import { queryState } from '#lib/query.svelte.js';
	import { thousands } from '#lib/format.js';
	import Seo from '#lib/Seo.svelte';
	import { absolute, SITE } from '#lib/site.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Groups 2 and 3 fit on one page; the 1st (7,000+ verbs) is browsed letter by letter.
	const ALL_MAX = 600;
	// A filter as short as "e" matches almost everything: cap what is drawn.
	const SHOW_MAX = 500;

	const g = $derived(data.group);
	const info = $derived(GROUPS[g]);
	const total = $derived(data.index.reduce((n, [, verbs]) => n + verbs.length, 0));
	const allFits = $derived(total <= ALL_MAX);

	const query = queryState();
	const letter = $derived.by(() => {
		const l = query.get('lettre');
		if (l && data.index.some(([x]) => x === l)) return l;
		return allFits ? null : data.index[0][0];
	});

	// Cleared when the group changes. Search keys are built on the first keystroke only.
	let filter = $derived.by(() => (data.group, ''));
	const q = $derived(norm(filter));
	const keyed = $derived(data.index.flatMap(([, verbs]) => verbs.map((v) => [norm(v), v] as const)));
	const matches = $derived.by(() => {
		if (!q) return null;
		const starts: string[] = [];
		const contains: string[] = [];
		for (const [k, v] of keyed) {
			if (k.startsWith(q)) starts.push(v);
			else if (k.includes(q)) contains.push(v);
		}
		return starts.concat(contains);
	});
	const list = $derived(
		matches ?? (letter ? data.index.find(([l]) => l === letter)![1] : data.index.flatMap(([, verbs]) => verbs))
	);

	// The list is plain links with no behaviour (SvelteKit routes them from one
	// document listener), so it is drawn as one HTML string: hydration adopts the
	// prerendered links instead of building hundreds of blocks.
	const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
	const listHtml = $derived(
		list
			.slice(0, SHOW_MAX)
			.map((v) => `<li><a href="/verbe/${esc(v)}" class="verb-link">${esc(v)}</a></li>`)
			.join('')
	);

	const name = $derived(`${g}${ordinal(g)} groupe`);
	const seo = $derived({
		title: `Verbes du ${name} | ${SITE.name}`,
		description: `Liste des ${thousands(total)} verbes du ${name} (${info.rule.toLowerCase()}) : ${info.examples.join(', ')}… Choisissez un verbe pour voir sa conjugaison complète.`,
		path: `/groupe/${g}`,
		jsonLd: {
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: SITE.name, item: absolute('/') },
				{ '@type': 'ListItem', position: 2, name: `Verbes du ${name}`, item: absolute(`/groupe/${g}`) }
			]
		}
	});

	const plural = (n: number) => `${thousands(n)} verbe${n === 1 ? '' : 's'}`;
</script>

<Seo {...seo} />

{#snippet tab(label: string, on: boolean, l: string | null, aria?: string)}
	<button
		type="button"
		aria-pressed={on}
		aria-label={aria}
		onclick={() => query.set('lettre', l)}
		class="h-9 min-w-9 rounded-lg px-3 text-sm {on ? 'bg-night font-semibold text-white' : 'bg-white font-medium text-ink hover:text-accent'}"
		>{label}</button
	>
{/snippet}

<section class="flex flex-col gap-3">
	<!-- The eyebrow is part of the h1, so the heading reads "Verbes du 1er groupe". -->
	<h1 class="m-0 font-display text-6xl leading-none tracking-[-0.03em]">
		<span class="eyebrow mb-2.5 block font-sans leading-normal">Verbes du</span>
		{g}<sup>{ordinal(g)}</sup> groupe
	</h1>
	<p class="m-0 text-[17px] font-semibold text-ink">{info.rule}</p>
	<p class="m-0 text-[17px] text-ink-soft">{info.detail}</p>
</section>

<nav aria-label="Groupes de verbes">
	<ul class="m-0 flex list-none flex-wrap gap-2 p-0">
		{#each GROUP_IDS as id (id)}
			<li>
				<a
					href="/groupe/{id}"
					aria-current={id === g ? 'page' : undefined}
					class="inline-flex h-10 items-center rounded-full border px-4 font-semibold no-underline {id === g
						? 'border-night bg-night text-white'
						: 'border-line bg-white text-ink hover:border-accent hover:text-accent'}"
					>{id}<sup>{ordinal(id)}</sup>&nbsp;groupe</a
				>
			</li>
		{/each}
	</ul>
</nav>

<section class="flex flex-col gap-4" aria-labelledby="liste">
	<h2 id="liste" class="sr-only">Liste des verbes</h2>
	<label class="flex flex-col gap-1.5">
		<span class="text-sm font-semibold text-muted">Filtrer les {thousands(total)} verbes du groupe</span>
		<input
			type="search"
			bind:value={filter}
			placeholder="ex. : pren, venir…"
			autocomplete="off"
			spellcheck="false"
			lang="fr"
			class="h-12 w-full max-w-md rounded-xl border border-line bg-white px-4 text-[17px] outline-none focus:border-accent"
		/>
	</label>

	{#if !matches}
		<div role="group" aria-label="Première lettre" class="flex flex-wrap gap-1">
			{#if allFits}{@render tab('Tous', letter === null, null)}{/if}
			{#each data.index as [l, verbs] (l)}
				{@render tab(l.toUpperCase(), letter === l, l, `${l.toUpperCase()}, ${plural(verbs.length)}`)}
			{/each}
		</div>
	{/if}

	<p class="m-0 text-sm text-muted" aria-live="polite">
		{#if matches}
			{plural(matches.length)} pour « {filter.trim()} »{#if matches.length > SHOW_MAX}
				— les {SHOW_MAX} premiers affichés, précisez la recherche{/if}
		{:else if letter}
			{plural(list.length)} en {letter.toUpperCase()}
		{:else}
			{plural(list.length)}
		{/if}
	</p>

	<ul lang="fr" class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-x-4 gap-y-1 p-0">
		{@html listHtml}
	</ul>
</section>
