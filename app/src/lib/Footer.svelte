<script lang="ts">
	import Logo from './Logo.svelte';
	import { SITE } from './site';

	// Build year: pages are prerendered, and each release rebuilds them.
	const year = new Date().getFullYear();
	// Official brand marks (filled, 24×24), shown as icon-only buttons.
	const socials = [
		{
			label: 'Code source sur GitHub',
			href: SITE.repo,
			icon: 'M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57v-2c-3.34.73-4.04-1.6-4.04-1.6-.55-1.4-1.34-1.77-1.34-1.77-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22v3.29c0 .32.21.7.82.58A12 12 0 0 0 12 .3'
		},
		{
			label: 'LinkedIn',
			href: 'https://www.linkedin.com/in/roberto-vallado/',
			icon: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z'
		}
	];
	const KOFI = 'https://ko-fi.com/F0I82CSISG';
</script>

<footer class="bg-night text-[#C9CDD6]">
	<div class="mx-auto flex max-w-[1200px] flex-col gap-7 px-8 pt-11 pb-7">
		<div class="flex flex-wrap items-center justify-between gap-6">
			<div class="flex flex-[1_1_320px] flex-col gap-2">
				<Logo />
				<p class="m-0 max-w-[400px] leading-normal text-night-text">
					Tous les verbes français, conjugués à tous les temps et à toutes les voix.
				</p>
			</div>
			<nav aria-label="Liens" class="flex flex-wrap items-center gap-2.5">
				{#each socials as l (l.href)}
					<a
						href={l.href}
						target="_blank"
						rel="noopener"
						aria-label={l.label}
						title={l.label}
						class="inline-flex size-11 items-center justify-center rounded-[10px] border border-night-line text-white no-underline hover:bg-night-2"
					>
						<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d={l.icon} /></svg>
					</a>
				{/each}
				<a
					href={KOFI}
					target="_blank"
					rel="noopener"
					class="inline-flex h-11 items-center gap-2 rounded-[10px] bg-kofi px-[18px] font-semibold text-white no-underline hover:brightness-95"
				>
					<svg class="motion-safe:animate-kofi-wiggle" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h12v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM16 11h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2" /></svg>Soutenir le projet</a
				>
			</nav>
		</div>
		<!-- Same bottom line as the author's other sites (Pensez Espagnol). -->
		<div class="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-[#2A2F3B] pt-5 text-[13px] text-night-text">
			<p class="m-0">
				Fait au Québec
				<!-- The favicon's fleur-de-lis, used as a stencil and filled white. -->
				<span
					role="img"
					aria-label="fleur de lys"
					class="mx-0.5 inline-block size-[1.15em] bg-white align-[-0.2em] [mask:url(/favicon.svg)_center/contain_no-repeat]"
				></span>
				avec 💙
			</p>
			<span>© {year}, {SITE.name}</span>
		</div>
	</div>
</footer>
