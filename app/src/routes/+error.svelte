<script lang="ts">
	import { page } from '$app/state';
	import Seo from '#lib/Seo.svelte';
</script>

<Seo
	title="{page.status === 404 ? 'Verbe introuvable' : 'Erreur'} | conjugueur"
	description="Cette page n’existe pas."
	path={page.url.pathname}
	noindex
/>

<section class="flex flex-col gap-3">
	<p class="eyebrow">Erreur {page.status}</p>
	<h1 class="m-0 font-display text-5xl leading-none tracking-[-0.03em]">
		{page.status === 404 ? 'Verbe introuvable.' : 'Une erreur est survenue.'}
	</h1>
	<p class="m-0 text-[17px] text-ink-soft">
		{#if page.status === 404}
			{#if page.params.infinitive}« {page.params.infinitive} » n’est pas dans le dictionnaire.{/if}
			Vérifiez l’orthographe ou utilisez la barre de recherche : elle corrige les fautes courantes.
		{:else}
			{page.error?.message ?? ''}
		{/if}
	</p>
	<p class="m-0"><a href="/" class="font-semibold">← Retour à l’accueil</a></p>
</section>
