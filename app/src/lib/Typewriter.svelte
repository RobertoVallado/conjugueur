<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	// Types each word, holds it, deletes it, then moves to a random other word
	// (same rhythm as robertovallado.dev). Screen readers get `label`, not the animation.
	let {
		words,
		label,
		typeMs = 70,
		deleteMs = 30,
		holdMs = 900,
		after
	}: {
		words: string[];
		label: string;
		typeMs?: number;
		deleteMs?: number;
		holdMs?: number;
		/** Shown after the cursor; `done` is true while a word is fully typed. */
		after?: Snippet<[index: number, done: boolean]>;
	} = $props();

	// The first word is fully typed in the prerendered HTML (crawlers, no JS, reduced motion).
	let index = $state(0);
	// svelte-ignore state_referenced_locally
	let shown = $state(words[0]);
	const done = $derived(shown === words[index]);

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let chars = shown.length;
		let deleting = true;
		let timer: ReturnType<typeof setTimeout>;
		const next = () => {
			if (words.length < 2) return 0;
			let i;
			do i = Math.floor(Math.random() * words.length);
			while (i === index);
			return i;
		};
		const tick = () => {
			if (document.hidden) return (timer = setTimeout(tick, 500)); // pause in background tabs
			const word = words[index];
			if (!deleting) {
				shown = word.slice(0, ++chars);
				if (chars === word.length) {
					deleting = true;
					return (timer = setTimeout(tick, holdMs));
				}
			} else {
				shown = word.slice(0, --chars);
				if (chars === 0) {
					deleting = false;
					index = next();
				}
			}
			timer = setTimeout(tick, deleting ? deleteMs : typeMs);
		};
		timer = setTimeout(tick, holdMs);
		return () => clearTimeout(timer);
	});
</script>

<span class="sr-only">{label}</span><span aria-hidden="true"
	><span>{shown}</span><span class="tw-cursor">|</span>{@render after?.(index, done)}</span
>

<style>
	.tw-cursor {
		margin-left: 1px;
		color: var(--color-accent);
		font-weight: 400;
		animation: tw-blink 1s step-start infinite;
	}
	@keyframes tw-blink {
		50% {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tw-cursor {
			animation: none;
		}
	}
</style>
