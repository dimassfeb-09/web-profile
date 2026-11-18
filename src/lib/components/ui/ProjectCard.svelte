<script lang="ts">
	import { CheckCircle2, Calendar } from 'lucide-svelte';
	import CachedImage from './CachedImage.svelte';
	import { preloadData } from '$app/navigation';

	function warm(href: string) {
		preloadData(href).catch(() => {});
	}

	const formatDate = (d: string | Date | null | undefined) => {
		if (!d) return '';
		return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(d));
	};

	let {
		title,
		description,
		imageUrl,
		imageHash = null,
		features,
		linkUrl,
		linkText,
		slug,
		techStack = [],
		date = null,
		priority = false
	}: {
		title: string;
		description: string;
		imageUrl: string | null;
		imageHash?: string | null;
		features: string[];
		linkUrl: string;
		linkText: string;
		slug?: string;
		techStack?: string[];
		date?: string | Date | null;
		priority?: boolean;
	} = $props();

	let containerRef = $state<HTMLDivElement | null>(null);
	// svelte-ignore state_referenced_locally
	let visibleCount = $state(techStack.length);
	let isCalculated = $state(false);

	$effect(() => {
		if (!containerRef) return;
		const calculateFit = () => {
			const container = containerRef;
			if (!container) return;
			const children = Array.from(container.children) as HTMLElement[];
			if (children.length === 0) return;
			const containerWidth = container.offsetWidth;
			let currentWidth = 0;
			let count = 0;
			const gap = 6;
			const moreIndicator = children.find((child) => child.dataset.more === 'true');
			const moreWidth = moreIndicator ? moreIndicator.offsetWidth + gap : 40;
			for (let i = 0; i < children.length; i++) {
				const child = children[i];
				if (child.dataset.more === 'true') continue;
				const childWidth = child.offsetWidth + gap;
				if (currentWidth + childWidth > containerWidth - (i < techStack.length - 1 ? moreWidth : 0)) break;
				currentWidth += childWidth;
				count++;
			}
			visibleCount = count;
			isCalculated = true;
		};
		calculateFit();
		const observer = new ResizeObserver(calculateFit);
		observer.observe(containerRef);
		return () => observer.disconnect();
	});
</script>

<article class="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
	<div class="aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-surface-container">
		{#if slug}
			<a href={`/projects/${slug}`} class="block h-full w-full" data-sveltekit-preload-data="hover" onmouseenter={() => warm(`/projects/${slug}`)} onfocus={() => warm(`/projects/${slug}`)}>
				<CachedImage src={imageUrl} hash={imageHash} alt={`${title} project by Dimas Febriyanto`} class="h-full w-full object-cover transition-transform duration-300 hover:scale-105" priority={priority} />
			</a>
		{:else}
			<CachedImage src={imageUrl} hash={imageHash} alt={`${title} project by Dimas Febriyanto`} class="h-full w-full object-cover" priority={priority} />
		{/if}
	</div>

	<div class="flex flex-1 flex-col p-6">
		<div bind:this={containerRef} class="mb-4 flex min-h-6 flex-nowrap gap-1.5 overflow-hidden {isCalculated ? 'opacity-100' : 'opacity-0'}">
			{#each techStack.slice(0, isCalculated ? visibleCount : techStack.length) as tag}
				<span class="shrink-0 whitespace-nowrap rounded-md border border-slate-200 dark:border-outline-variant bg-slate-50 dark:bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-on-surface-variant">
					{tag}
				</span>
			{/each}
			{#if techStack.length > visibleCount}
				<span data-more="true" class="shrink-0 whitespace-nowrap text-[11px] text-slate-400 dark:text-on-surface-variant">+{techStack.length - visibleCount}</span>
			{/if}
		</div>

		<h3 class="font-headline text-xl font-semibold text-slate-900 dark:text-on-background">{title}</h3>
		{#if date}
			<p class="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-on-surface-variant">
				<Calendar class="h-3.5 w-3.5" />
				{formatDate(date)}
			</p>
		{/if}
		<p class="mt-3 text-sm leading-6 text-slate-600 dark:text-on-surface-variant line-clamp-2">{description}</p>

		<ul class="mt-5 space-y-2">
			{#each features.slice(0, 3) as feature}
				<li class="flex items-start gap-2 text-sm text-slate-600 dark:text-on-surface-variant">
					<CheckCircle2 class="mt-0.5 h-[16px] w-[16px] shrink-0 text-primary" />
					<span>{feature}</span>
				</li>
			{/each}
		</ul>

		<div class="mt-auto flex items-center justify-between gap-4 pt-6">
			{#if slug}
				<a href={`/projects/${slug}`} class="text-sm font-medium text-slate-600 dark:text-on-surface-variant transition-colors hover:text-primary" data-sveltekit-preload-data="hover" onmouseenter={() => warm(`/projects/${slug}`)}>
					Details
				</a>
			{/if}
			<a class="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700" href={linkUrl} target="_blank" rel="noopener noreferrer">
				{linkText}
			</a>
		</div>
	</div>
</article>