<script lang="ts">
	import { absolute, SITE } from './site';

	// One page's title, description, canonical URL, social cards and structured data.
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
	<meta name="twitter:card" content="summary" />
	{#if ld}{@html ld}{/if}
</svelte:head>
