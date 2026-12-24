<script lang="ts">
	import { getProxiedImageUrl, getResponsiveImage, versionedImageUrl } from '$lib/utils/image-url';

	let {
		src,
		hash = null,
		alt,
		class: klass = '',
		loading = 'lazy',
		priority = false,
		fallback = '/images/project-placeholder.jpeg',
		width,
		height,
		sizes
	}: {
		src: string | null | undefined;
		hash?: string | null;
		alt: string;
		class?: string;
		loading?: 'lazy' | 'eager';
		priority?: boolean;
		fallback?: string;
		width?: number;
		height?: number;
		/** Opt in to responsive CDN thumbnails; omit for full-resolution previews. */
		sizes?: string;
	} = $props();

	const original = $derived(versionedImageUrl(src, hash) || fallback);
	const responsive = $derived(sizes ? getResponsiveImage(src, hash) : null);
	const preferred = $derived(
		responsive?.src || (sizes ? original : getProxiedImageUrl(src, hash, width ?? (priority ? 828 : 640))) || fallback
	);

	let failedSource = $state('');
	let errorStage = $state(0);
	const stage = $derived(failedSource === preferred ? errorStage : 0);
	const current = $derived(stage === 0 ? preferred : stage === 1 ? original : fallback);

	function onError() {
		// A missing optimizer variant or AVIF counterpart must not break the card.
		// Clearing srcset on fallback prevents the browser choosing the failed variant again.
		const nextStage = stage === 0 && preferred !== original ? 1 : 2;
		failedSource = preferred;
		errorStage = nextStage;
	}
</script>

<!-- The browser owns fetching/decoding and HTTP caching. Do not instantiate a
     second Image() on hydration: that bypasses native lazy loading and can
     download the full-size file even when srcset selects a smaller candidate. -->
{#key preferred}
	<img
		src={current}
		srcset={stage === 0 ? responsive?.srcset : undefined}
		sizes={stage === 0 && responsive ? sizes : undefined}
		{alt}
		{width}
		{height}
		class={klass}
		loading={priority ? 'eager' : loading}
		decoding="async"
		fetchpriority={priority ? 'high' : 'auto'}
		onerror={current !== fallback ? onError : undefined}
	/>
{/key}
