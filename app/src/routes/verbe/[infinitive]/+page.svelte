<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { conjugate, hasPassive, isImpersonal, nominalForms, ordinal } from '#lib/conjugate.js';
	import Seo from '#lib/Seo.svelte';
	import { absolute, SITE } from '#lib/site.js';
	import type { TenseSet, Voice } from '#lib/types.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const v = $derived(data.verb);
	const passiveOk = $derived(hasPassive(v));

	// State lives in the URL so a link reproduces the view. Pages are
	// prerendered without a query string, so the URL is only read once in the browser.
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const params = $derived(mounted ? page.url.searchParams : null);
	const voice: Voice = $derived(params?.get('voix') === 'passive' && passiveOk ? 'passive' : 'active');
	const set: TenseSet = $derived(params?.get('temps') === 'composes' ? 'compose' : 'simple');

	const moods = $derived(conjugate(v, data.aux, voice, set));
	const shown = $derived(moods.filter((m) => m.tenses.length));
	const forms = $derived(nominalForms(v, voice, set));

	function pick(key: 'voix' | 'temps', value: string | null) {
		const u = new URL(page.url.href);
		if (value) u.searchParams.set(key, value);
		else u.searchParams.delete(key);
		goto(u, { replace: true, reset: false });
	}

	const voiceBtns = $derived([
		{ label: 'Voix active', on: voice === 'active', disabled: false, go: () => pick('voix', null) },
		{
			label: 'Voix passive',
			on: voice === 'passive',
			disabled: !passiveOk,
			go: () => pick('voix', 'passive')
		}
	]);
	const setBtns = $derived([
		{ label: 'Temps simples', on: set === 'simple', disabled: false, go: () => pick('temps', null) },
		{ label: 'Temps composés', on: set === 'compose', disabled: false, go: () => pick('temps', 'composes') }
	]);

	// Search snippet: real forms, so the result answers the query on its own.
	const seo = $derived.by(() => {
		const pres = (v.tenses.indicatif?.present ?? []).filter(Boolean);
		const sample = pres.length ? ` : ${[pres[0], pres[3] ?? pres.at(-1)].join(', ')}…` : '.';
		return {
			title: `Conjugaison du verbe ${v.infinitive} | ${SITE.name}`,
			description:
				`Conjugaison du verbe ${v.infinitive} à tous les temps et à toutes les voix${sample} ` +
				`Verbe du ${v.group}${ordinal(v.group)} groupe, auxiliaire ${v.auxiliary}. Présent, passé composé, imparfait, futur, subjonctif, conditionnel, impératif.`,
			path: `/verbe/${v.infinitive}`,
			jsonLd: {
				'@context': 'https://schema.org',
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: SITE.name, item: absolute('/') },
					{ '@type': 'ListItem', position: 2, name: v.infinitive, item: absolute(`/verbe/${v.infinitive}`) }
				]
			}
		};
	});

	const facts = $derived([
		{ label: 'Auxiliaire', value: v.auxiliary },
		{ label: 'Construction', value: v.transitive ? 'transitif direct' : 'non renseignée' },
		{ label: 'Usage', value: isImpersonal(v) ? 'impersonnel' : 'personnel' }
	]);
</script>

<Seo {...seo} />

{#snippet segmented(label: string, btns: typeof voiceBtns)}
	<div role="group" aria-label={label} class="flex gap-1 rounded-xl border border-line bg-white p-1">
		{#each btns as b (b.label)}
			<button
				type="button"
				aria-pressed={b.on}
				disabled={b.disabled}
				title={b.disabled ? 'Pas de voix passive : verbe intransitif' : undefined}
				onclick={b.go}
				class="h-10 rounded-[9px] px-[18px] disabled:cursor-not-allowed disabled:opacity-40 {b.on
					? 'bg-night font-semibold text-white'
					: 'font-medium text-[#3A3F47]'}">{b.label}</button
			>
		{/each}
	</div>
{/snippet}

<section class="flex flex-wrap items-stretch gap-6">
	<div class="flex min-w-0 flex-[999_1_520px] flex-col justify-center gap-2.5">
		<!-- The eyebrow is part of the h1, so the heading reads "Conjugaison du verbe lire". -->
		<h1 class="m-0 font-display text-[72px] leading-none tracking-[-0.03em] break-words" lang="fr">
			<span class="eyebrow mb-2.5 block font-sans leading-normal">Conjugaison du verbe</span>
			{v.infinitive}
		</h1>
		<p class="m-0 text-[17px] text-ink-soft">verbe du {v.group}<sup>{ordinal(v.group)}</sup> groupe</p>
	</div>
	<dl class="m-0 grid flex-[1_1_380px] grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line">
		<div class="bg-white px-[18px] py-3.5">
			<dt class="text-xs text-muted">Groupe</dt>
			<dd class="m-0 mt-1 font-semibold">{v.group}<sup>{ordinal(v.group)}</sup> groupe</dd>
		</div>
		{#each facts as x (x.label)}
			<div class="bg-white px-[18px] py-3.5">
				<dt class="text-xs text-muted">{x.label}</dt>
				<dd class="m-0 mt-1 font-semibold">{x.value}</dd>
			</div>
		{/each}
	</dl>
</section>

<div
	class="sticky top-0 z-[2] flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line bg-paper py-3"
>
	<div class="flex flex-wrap gap-3">
		{@render segmented('Voix', voiceBtns)}
		{@render segmented('Temps', setBtns)}
	</div>
	<nav aria-label="Modes" class="flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-medium">
		{#each shown as m (m.id)}
			<a href="#{m.id}" class="no-underline" style:color={m.ink}>{m.name}</a>
		{/each}
		<a href="#formes" class="text-slate no-underline">Infinitif &amp; participes</a>
	</nav>
</div>

{#if !shown.length}
	<p class="m-0 rounded-[14px] border border-line bg-white px-5 py-4 text-ink-soft">
		Aucune forme {set === 'simple' ? 'simple' : 'composée'} pour ce verbe{voice === 'passive' ? ' à la voix passive' : ''}
		dans les données (Lefff).
	</p>
{/if}

{#each moods as m (m.id)}
	{#if m.tenses.length}
		<section id={m.id} class="flex scroll-mt-20 flex-col gap-3.5">
			<div class="flex items-baseline gap-3">
				<h2 class="m-0 font-display text-[26px] tracking-[-0.01em]" style:color={m.ink}>{m.name}</h2>
				<span class="text-[13px] text-muted">{m.note}</span>
			</div>
			<div class="card-grid">
				{#each m.tenses as t (t.key)}
					<article class="overflow-hidden rounded-[14px] border border-line bg-white">
						<h3 class="m-0 px-4 py-[11px] text-[15px] font-semibold" style:background={m.tint} style:color={m.ink}>
							{t.name}
						</h3>
						<div class="flex flex-col gap-[7px] px-4 pt-3 pb-4">
							{#each t.rows as r, i (i)}
								<div class="flex gap-2.5 leading-[1.35]">
									<span class="flex-[0_0_96px] text-muted">{r.p}</span>
									{#if r.f}
										<span class="font-semibold" lang="fr">{r.f}</span>
									{:else}
										<span class="text-[#8A8F99]" title="forme inexistante">—</span>
									{/if}
								</div>
							{/each}
						</div>
					</article>
				{/each}
			</div>
		</section>
	{/if}
{/each}

<section id="formes" class="flex scroll-mt-20 flex-col gap-3.5">
	<h2 class="m-0 font-display text-[26px] tracking-[-0.01em] text-slate">Infinitif &amp; participes</h2>
	<div class="card-grid">
		{#each forms as r (r.p)}
			<div class="flex flex-col gap-1 rounded-[14px] border border-line bg-white px-4 py-3.5">
				<span class="text-xs text-muted">{r.p}</span>
				<span class="text-[17px] font-semibold" lang="fr">{r.f}</span>
			</div>
		{/each}
	</div>
</section>
