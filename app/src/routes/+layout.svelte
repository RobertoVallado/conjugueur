<script lang="ts">
	import '@fontsource-variable/inter';
	import '@fontsource-variable/space-grotesk';
	import '../app.css';
	import { dev } from '$app/env';
	import { onMount } from 'svelte';
	import Logo from '#lib/Logo.svelte';
	import Search from '#lib/Search.svelte';
	import Footer from '#lib/Footer.svelte';
	import { startDataset, whenIndexed } from '#lib/dataset.js';

	let { children } = $props();

	// After first paint, a Web Worker fetches the dataset (~70 KB gzipped), parses it
	// and builds the form index off the main thread. From then on everything is local.
	// A few seconds after that, the service worker installs the offline cache. It reuses
	// what the browser just downloaded; any sooner, it competes with the page settling
	// (measured: +50 ms blocking time on /groupe/1).
	onMount(() => {
		startDataset();
		if (dev || !('serviceWorker' in navigator)) return;
		whenIndexed().then(() => setTimeout(() => navigator.serviceWorker.register('/service-worker.js'), 3000));
	});
</script>

<!-- Column layout: main grows, so the footer sits at the bottom on short pages. -->
<div class="flex min-h-screen flex-col bg-paper font-sans text-[15px] text-ink">
	<header class="bg-night text-white">
		<div class="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-10 gap-y-5 px-8 py-[18px]">
			<Logo />
			<Search />
		</div>
	</header>
	<main class="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-8 pt-10 pb-18">
		{@render children()}
	</main>
	<Footer />
</div>
