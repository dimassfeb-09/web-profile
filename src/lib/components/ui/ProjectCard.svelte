<script lang="ts">
	import { ArrowRight, ArrowUpRight, Calendar } from 'lucide-svelte';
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
		linkUrl,
		linkText,
		slug,
		techStack = [],
		date = null,
		priority = false,
		featured = false
	}: {
		title: string;
		description: string;
		imageUrl: string | null;
		imageHash?: string | null;
		linkUrl: string;
		linkText: string;
		slug?: string;
		techStack?: string[];
		date?: string | Date | null;
		priority?: boolean;
		featured?: boolean;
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

<article
	class="group flex h-full overflow-hidden rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md {featured
		? 'flex-col md:col-span-2 md:grid md:grid-cols-12'
		: 'flex-col'}"
>
	<div
		class="overflow-hidden bg-slate-100 dark:bg-surface-container {featured
			? 'aspect-[16/9] w-full md:col-span-7 md:aspect-auto md:h-full md:min-h-[280px]'
			: 'aspect-[16/9] w-full'}"
	>
		{#if slug}
			<a
				href={`/projects/${slug}`}
				class="block h-full w-full"
				data-sveltekit-preload-data="hover"
				onmouseenter={() => warm(`/projects/${slug}`)}
				onfocus={() => warm(`/projects/${slug}`)}
			>
				<CachedImage
					src={imageUrl}
					hash={imageHash}
					alt={`${title} project by Dimas Febriyanto`}
					class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
					priority={priority}
				/>
			</a>
		{:else}
			<CachedImage
				src={imageUrl}
				hash={imageHash}
				alt={`${title} project by Dimas Febriyanto`}
				class="h-full w-full object-cover"
				priority={priority}
			/>
		{/if}
	</div>

	<div class="flex flex-1 flex-col p-6 {featured ? 'md:col-span-5 md:justify-between md:p-7' : ''}">
		<div>
			{#if featured}
				<span class="mb-3 inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 font-label text-[11px] font-semibold uppercase tracking-wider text-primary">
					Featured
				</span>
			{/if}

			{#if techStack.length > 0}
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
			{/if}

			<h3 class="font-headline font-semibold text-slate-900 dark:text-on-background {featured ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'}">{title}</h3>
			{#if date}
				<p class="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-on-surface-variant">
					<Calendar class="h-3.5 w-3.5" />
					{formatDate(date)}
				</p>
			{/if}
			<p class="mt-3 text-sm leading-6 text-slate-600 dark:text-on-surface-variant {featured ? 'line-clamp-3' : 'line-clamp-2'}">{description}</p>
		</div>

		<div class="mt-auto flex items-center justify-between gap-4 pt-6">
			{#if slug}
				<a
					href={`/projects/${slug}`}
					class="inline-flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-on-surface-variant transition-colors hover:text-primary"
					data-sveltekit-preload-data="hover"
					onmouseenter={() => warm(`/projects/${slug}`)}
				>
					Details
					<ArrowRight class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
				</a>
			{/if}
			<a
				class="ml-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-all duration-200 hover:bg-primary-container focus:outline-none focus:ring-2 focus:ring-primary/30"
				href={linkUrl}
				target="_blank"
				rel="noopener noreferrer"
			>
				{linkText}
				<ArrowUpRight class="h-3.5 w-3.5" />
			</a>
		</div>
	</div>
</article>