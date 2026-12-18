<script lang="ts">
	import '@fontsource-variable/inter';
	import '@fontsource-variable/space-grotesk';
	import '../app.css';
	import { onMount } from 'svelte';
	import Logo from '#lib/Logo.svelte';
	import Search from '#lib/Search.svelte';
	import Footer from '#lib/Footer.svelte';
	import { startDataset } from '#lib/dataset.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	// After first paint, a Web Worker fetches the dataset (~70 KB gzipped), parses it
	// and builds the form index off the main thread. From then on everything is local.
	onMount(() => startDataset(data.dataVersion));
</script>

<!-- Column layout: main grows, so the footer sits at the bottom on short pages. -->
<div class="flex min-h-screen flex-col bg-paper font-sans text-[15px] text-ink">
	<header class="bg-night text-white">
		<div class="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-10 gap-y-5 px-8 py-[18px]">
			<Logo />
			<Search version={data.dataVersion} />
		</div>
	</header>
	<main class="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-8 pt-10 pb-18">
		{@render children()}
	</main>
	<Footer />
</div>
