<script lang="ts">
	import { goto, preloadCode } from '$app/navigation';
	import { ordinal } from './conjugate';
	import { search, startDataset, whenIndexed } from './dataset';
	import type { SearchHit } from './types';

	let { version }: { version: string } = $props();

	let q = $state('');
	let hits: SearchHit[] = $state([]);
	let active = $state(0);
	let open = $state(false);
	let broken = $state(false);
	let input: HTMLInputElement;

	// The search runs in the dataset worker (well under a frame): no debounce, no network.
	// Only the newest keystroke's answer is shown.
	let seq = 0;
	async function run() {
		const term = q.trim();
		const mine = ++seq;
		if (!term) {
			hits = [];
			open = false;
			return;
		}
		let result: SearchHit[];
		try {
			result = await search(term);
		} catch {
			broken = true;
			return;
		}
		if (mine !== seq) return;
		hits = result;
		active = 0;
		open = hits.length > 0;
	}

	function warm() {
		preloadCode('/verbe/[infinitive]');
		startDataset(version);
		// Conjugated forms become searchable once the index is built: refresh then.
		whenIndexed().then(() => {
			if (q) run();
		});
	}

	function pick(h: SearchHit) {
		open = false;
		q = '';
		hits = [];
		input.blur();
		goto(`/verbe/${encodeURIComponent(h.infinitive)}`);
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' && open) {
			active = (active + 1) % hits.length;
			e.preventDefault();
		} else if (e.key === 'ArrowUp' && open) {
			active = (active - 1 + hits.length) % hits.length;
			e.preventDefault();
		} else if (e.key === 'Escape') {
			if (open) open = false;
			else q = '';
		}
	}

	function globalKey(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		const typing = t.closest('input, textarea, [contenteditable]');
		if ((e.key === '/' && !typing) || (e.key === 'k' && (e.metaKey || e.ctrlKey))) {
			e.preventDefault();
			input.focus();
		}
	}
</script>

<svelte:window onkeydown={globalKey} />

<form
	class="relative flex min-w-0 max-w-[560px] flex-[1_1_380px] gap-2"
	role="search"
	onsubmit={(e) => {
		e.preventDefault();
		if (hits[active]) pick(hits[active]);
	}}
>
	<label for="q" class="sr-only">Rechercher un verbe</label>
	<input
		bind:this={input}
		bind:value={q}
		oninput={run}
		onkeydown={onKey}
		onfocus={warm}
		onblur={() => (open = false)}
		id="q"
		type="search"
		autocomplete="off"
		spellcheck="false"
		placeholder="Rechercher un verbe…"
		role="combobox"
		aria-expanded={open}
		aria-controls="q-results"
		aria-activedescendant={open ? `q-r${active}` : undefined}
		class="h-11 min-w-0 flex-1 rounded-[10px] border border-night-line bg-night-2 px-4 text-white placeholder:text-[#8b91a0]"
	/>
	<button
		type="submit"
		aria-label="Afficher la conjugaison"
		title="Afficher la conjugaison"
		class="inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-white text-night"
	>
		<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
	</button>
	{#if open}
		<ul
			id="q-results"
			role="listbox"
			class="absolute top-12 right-0 left-0 z-10 overflow-hidden rounded-xl border border-line bg-white text-ink shadow-lg"
		>
			{#each hits as h, i (h.infinitive + (h.match ?? ''))}
				<li
					id={`q-r${i}`}
					role="option"
					aria-selected={i === active}
					class="flex cursor-pointer items-baseline justify-between gap-4 px-4 py-2.5 {i === active
						? 'bg-[#EEF1FB]'
						: ''}"
					onmousedown={() => pick(h)}
					onmouseenter={() => (active = i)}
				>
					<span class="font-semibold" lang="fr">{h.infinitive}</span>
					<span class="text-right text-xs text-muted">
						{#if h.match}<b class="text-accent" lang="fr">{h.match}</b> — {h.where} · {/if}{h.group}<sup>{ordinal(h.group)}</sup> gr. · {h.auxiliary}
					</span>
				</li>
			{/each}
		</ul>
	{/if}
	{#if broken}
		<p role="alert" class="absolute top-12 right-0 left-0 z-10 m-0 rounded-xl bg-white px-4 py-2.5 text-sm text-ink shadow-lg">
			Recherche indisponible pour le moment. Rechargez la page.
		</p>
	{/if}
	<p class="sr-only" aria-live="polite">{open ? `${hits.length} résultats` : ''}</p>
</form>
