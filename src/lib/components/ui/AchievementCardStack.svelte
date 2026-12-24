<script lang="ts">
	import { ArrowUpRight, Award, ChevronLeft, ChevronRight } from 'lucide-svelte';
	import CachedImage from './CachedImage.svelte';
	import { preloadData } from '$app/navigation';

	export interface StackAchievement {
		id: string;
		slug: string;
		title: string;
		description: string;
		image_url: string | null;
		image_hash?: string | null;
		date: string | Date | null;
	}

	let {
		achievements = []
	}: {
		achievements: StackAchievement[];
	} = $props();

	const items = $derived(
		achievements.filter((a) => Boolean(a.image_url && a.image_url.trim())).slice(0, 5)
	);

	let activeIndex = $state(0);
	let dragX = $state(0);
	let isDragging = $state(false);
	let startX = 0;
	let didDrag = false;

	$effect(() => {
		if (activeIndex >= items.length && items.length > 0) {
			activeIndex = 0;
		}
	});

	function next() {
		if (items.length <= 1) return;
		activeIndex = (activeIndex + 1) % items.length;
	}

	function prev() {
		if (items.length <= 1) return;
		activeIndex = (activeIndex - 1 + items.length) % items.length;
	}

	function formatYear(dateValue: string | Date | null): string {
		if (!dateValue) return '';
		const d = new Date(dateValue);
		if (Number.isNaN(d.getTime())) return '';
		return String(d.getFullYear());
	}

	function getStackStyle(offset: number, isFront: boolean): string {
		if (isFront && isDragging) {
			const rot = Math.max(-10, Math.min(10, dragX * 0.05));
			return `transform: translate3d(${dragX}px, 0, 0) rotate(${rot}deg); z-index: 30; opacity: 1;`;
		}

		if (offset === 0) {
			return 'transform: translate3d(0, 0, 0) rotate(0deg) scale(1); z-index: 30; opacity: 1;';
		}
		if (offset === 1) {
			return 'transform: translate3d(14px, 10px, 0) rotate(3deg) scale(0.96); z-index: 20; opacity: 0.92;';
		}
		if (offset === 2) {
			return 'transform: translate3d(-12px, 18px, 0) rotate(-3deg) scale(0.92); z-index: 10; opacity: 0.8;';
		}
		return 'transform: translate3d(0, 24px, 0) rotate(1.5deg) scale(0.88); z-index: 0; opacity: 0; pointer-events: none;';
	}

	function handlePointerDown(e: PointerEvent) {
		if (items.length <= 1) return;
		// Don't start drag when clicking interactive links/buttons inside the card
		if ((e.target as HTMLElement)?.closest('a, button')) return;
		isDragging = true;
		didDrag = false;
		startX = e.clientX;
		dragX = 0;
		(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
	}

	function handlePointerMove(e: PointerEvent) {
		if (!isDragging) return;
		const delta = e.clientX - startX;
		if (Math.abs(delta) > 6) {
			didDrag = true;
		}
		dragX = delta;
	}

	function handlePointerEnd() {
		if (!isDragging) return;
		const threshold = 48;
		if (dragX <= -threshold) {
			next();
		} else if (dragX >= threshold) {
			prev();
		} else if (!didDrag) {
			next();
		}
		isDragging = false;
		dragX = 0;
	}
</script>

{#if items.length > 0}
	<div
		class="w-full max-w-sm sm:max-w-md mx-auto xl:mx-0 xl:ml-auto select-none"
		role="region"
		aria-label="Featured achievements card stack"
	>
		<!-- Stacked cards viewport -->
		<div
			class="relative aspect-[4/3] w-full touch-pan-y rounded-2xl"
			role="group"
			aria-roledescription="carousel"
			aria-label="Achievement cards"
		>
			{#each items as item, i (item.id || item.slug || i)}
				{@const offset = (i - activeIndex + items.length) % items.length}
				{@const isFront = offset === 0}
				<div
					class="absolute inset-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface-container-low shadow-lg will-change-transform {isFront && !isDragging ? 'cursor-grab active:cursor-grabbing' : ''} {isDragging && isFront ? '' : 'transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'}"
					style={getStackStyle(offset, isFront)}
					onpointerdown={isFront ? handlePointerDown : undefined}
					onpointermove={isFront ? handlePointerMove : undefined}
					onpointerup={isFront ? handlePointerEnd : undefined}
					onpointercancel={isFront ? handlePointerEnd : undefined}
					aria-hidden={!isFront}
				>
					<div class="relative h-full w-full bg-slate-100 dark:bg-surface-container">
						<CachedImage
							src={item.image_url}
							hash={item.image_hash}
							alt={`${item.title} achievement by Dimas Febriyanto`}
							class="h-full w-full object-cover pointer-events-none"
							priority={i === 0}
							loading={isFront ? "eager" : "lazy"}
							width={640}
							height={480}
							sizes="(min-width: 640px) 448px, min(384px, calc(100vw - 96px))"
						/>

						<!-- Subtle bottom gradient for legibility -->
						<div
							class="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/40 to-transparent"
						></div>

						<!-- Top badge -->
						<div class="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
							<span
								class="inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md px-2.5 py-1 font-label text-[11px] font-medium text-white border border-white/15"
							>
								<Award class="h-3 w-3 text-amber-300" />
								Achievement
							</span>
							{#if formatYear(item.date)}
								<span
									class="rounded-full bg-black/55 backdrop-blur-md px-2.5 py-1 font-label text-[11px] font-medium text-white/90 border border-white/15"
								>
									{formatYear(item.date)}
								</span>
							{/if}
						</div>

						<!-- Bottom caption + link -->
						<div class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
							<div class="min-w-0">
								<p class="font-headline text-sm sm:text-base font-semibold text-white line-clamp-1">
									{item.title}
								</p>
								<p class="mt-0.5 text-xs text-white/75 line-clamp-1">
									{item.description}
								</p>
							</div>

							<a
								href={`/achievements/${item.slug}`}
								tabindex={isFront ? 0 : -1}
								aria-label={`View ${item.title} detail`}
								data-sveltekit-preload-data="hover"
								onmouseenter={() => preloadData(`/achievements/${item.slug}`).catch(() => {})}
								class="shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-sm transition-transform duration-200 hover:scale-105 hover:bg-white focus:outline-none focus:ring-2 focus:ring-white/60"
							>
								<ArrowUpRight class="h-4 w-4" />
							</a>
						</div>
					</div>
				</div>
			{/each}
		</div>

		<!-- Controls below stack -->
		{#if items.length > 1}
			<div class="mt-7 flex items-center justify-between gap-3 px-1">
				<div class="flex items-center gap-1.5" role="tablist" aria-label="Achievement slides">
					{#each items as item, i (item.id || item.slug || i)}
						<button
							type="button"
							role="tab"
							aria-selected={i === activeIndex}
							aria-label={`Show achievement ${i + 1}: ${item.title}`}
							onclick={() => (activeIndex = i)}
							class="h-1.5 rounded-full transition-all duration-300 {i === activeIndex
								? 'w-6 bg-primary'
								: 'w-1.5 bg-outline-variant hover:bg-outline'}"
						></button>
					{/each}
				</div>

				<div class="flex items-center gap-2">
					<span class="font-label text-xs text-on-surface-variant tabular-nums">
						{activeIndex + 1} / {items.length}
					</span>
					<div class="flex items-center gap-1">
						<button
							type="button"
							onclick={prev}
							aria-label="Previous achievement"
							class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface text-on-background transition-colors hover:bg-surface-container-low focus:outline-none focus:ring-2 focus:ring-primary/30"
						>
							<ChevronLeft class="h-4 w-4" />
						</button>
						<button
							type="button"
							onclick={next}
							aria-label="Next achievement"
							class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface text-on-background transition-colors hover:bg-surface-container-low focus:outline-none focus:ring-2 focus:ring-primary/30"
						>
							<ChevronRight class="h-4 w-4" />
						</button>
					</div>
				</div>
			</div>
		{/if}
	</div>
{/if}
