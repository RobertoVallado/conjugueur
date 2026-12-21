// View state kept in the query string (?voix=passive, ?lettre=p), so a link or
// Back reproduces the view. Pages are prerendered without a query string, so
// it is only read once mounted. Call during component setup.
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { onMount } from 'svelte';

export function queryState() {
	let mounted = $state(false);
	onMount(() => (mounted = true));
	return {
		get: (key: string) => (mounted ? page.url.searchParams.get(key) : null),
		set(key: string, value: string | null) {
			const u = new URL(page.url.href);
			if (value) u.searchParams.set(key, value);
			else u.searchParams.delete(key);
			goto(u, { replace: true, reset: false });
		}
	};
}
