<script lang="ts">
	import '../app.css';
	import '../styles/fonts.css';
	import favicon from '$lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { theme } from '$lib/theme.svelte';

	let { children } = $props();

	// ponytail: register SW for image cross-origin cacheFirst (offline + instant repeat)
	onMount(() => {
		theme.init();
		const idle = (cb: () => void) => {
			const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
			if (ric) ric(cb, { timeout: 2000 });
			else setTimeout(cb, 1200);
		};
		idle(() => {
			if ('serviceWorker' in navigator) navigator.serviceWorker.register('/service-worker.js').catch(() => {});
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />

	<link rel="preconnect" href="https://atgnqunmelvquqdwkmnq.supabase.co" crossorigin="anonymous" />
	<link
		rel="preload"
		href="/fonts/plus-jakarta-sans-variable-latin.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
	<link
		rel="preload"
		href="/fonts/inter-variable-latin.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>

	<meta name="google-site-verification" content="dMV7PozYETjXCdfSgpj2dI8_X1UPwn8us9ntkgcsjyY" />
</svelte:head>

{@render children()}