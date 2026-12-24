<script lang="ts">
	import { ArrowRight } from 'lucide-svelte';
	import CachedImage from './CachedImage.svelte';
	import { preloadData } from '$app/navigation';

	let {
		slug,
		title,
		description,
		imageUrl,
		imageHash,
		date,
	}: {
		slug: string;
		title: string;
		description: string;
		imageUrl: string | null;
		imageHash?: string | null;
		date: string | Date | null;
	} = $props();

	function formatDate(dateValue: string | Date | null) {
		if (!dateValue) return '';
		const date = new Date(dateValue);
		return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
	}
</script>

<a
	href={`/achievements/${slug}`}
	class="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
	data-sveltekit-preload-data="hover"
	onmouseenter={() => preloadData(`/achievements/${slug}`).catch(() => {})}
	onfocus={() => preloadData(`/achievements/${slug}`).catch(() => {})}
>
	<div class="aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-surface-container">
		<CachedImage src={imageUrl} hash={imageHash} alt={`${title} achievement by Dimas Febriyanto`} class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" width={640} height={360} sizes="(min-width: 768px) 46vw, calc(100vw - 48px)" />
	</div>
	<div class="flex flex-1 flex-col p-6">
		<div class="mb-3 flex items-start justify-between gap-3">
			<h3 class="font-headline text-lg font-semibold text-slate-900 dark:text-on-background line-clamp-2">{title}</h3>
			<span class="shrink-0 rounded-md bg-slate-100 dark:bg-surface-container px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-on-surface-variant">{formatDate(date)}</span>
		</div>
		<p class="text-sm leading-6 text-slate-600 dark:text-on-surface-variant line-clamp-2">{description}</p>
		<div class="mt-5 flex items-center gap-1.5 text-sm font-medium text-primary">
			View detail
			<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1" />
		</div>
	</div>
</a>