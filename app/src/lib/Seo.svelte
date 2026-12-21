<script lang="ts">
	import { absolute, SITE } from './site';

	// One page's title, description, canonical URL, social cards and structured data.
	// The share image (static/og.png, 1200×630) is the same for every page.
	// The canonical URL never carries ?voix= or ?temps=, so every view of a verb
	// counts as one page for search engines.
	let {
		title,
		description,
		path,
		jsonLd = null,
		noindex = false
	}: { title: string; description: string; path: string; jsonLd?: object | null; noindex?: boolean } = $props();

	const url = $derived(absolute(path));
	// "<" is escaped so the JSON can never close the script tag early.
	const ld = $derived(jsonLd && `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</` + 'script>');
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if noindex}
		<meta name="robots" content="noindex" />
	{:else}
		<link rel="canonical" href={url} />
	{/if}
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={SITE.name} />
	<meta property="og:locale" content="fr_CA" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={absolute('/og.png')} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="conjugueur : conjugué à l’instant." />
	<meta name="twitter:card" content="summary_large_image" />
	{#if ld}{@html ld}{/if}
</svelte:head>
