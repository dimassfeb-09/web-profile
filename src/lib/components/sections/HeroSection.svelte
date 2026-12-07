<script lang="ts">
	import AchievementCardStack, { type StackAchievement } from '../ui/AchievementCardStack.svelte';

	let {
		data,
		achievements = [],
	}: {
		data: { badge_text: string; headline: string; subheadline: string; description: string; cv_url: string };
		achievements?: StackAchievement[];
	} = $props();

	const hasStack = $derived(achievements.some((a) => Boolean(a.image_url && a.image_url.trim())));
</script>

<section class="relative flex min-h-[calc(100vh-5.5rem)] flex-col justify-center px-6 py-16 sm:px-8 sm:py-20 lg:px-16">
	<div
		class="mx-auto w-full max-w-6xl {hasStack
			? 'grid grid-cols-1 items-center gap-12 xl:grid-cols-12 xl:gap-10'
			: ''}"
	>
		<div class={hasStack ? 'xl:col-span-7' : ''}>
			<p
				class="font-label text-xs font-semibold uppercase tracking-[0.2em] text-on-surface-variant animate-fade-up"
				style="animation-delay: 0.05s; animation-fill-mode: both;"
			>
				Dimas Febriyanto
			</p>

			<h1
				class="mt-4 max-w-3xl font-headline text-5xl font-bold leading-[1.05] tracking-tight text-on-background sm:text-6xl lg:text-7xl animate-fade-up"
				style="animation-delay: 0.15s; animation-fill-mode: both;"
			>
				{data.subheadline}
			</h1>

			<p
				class="mt-6 max-w-xl font-body text-lg leading-relaxed text-on-surface-variant animate-fade-up"
				style="animation-delay: 0.3s; animation-fill-mode: both;"
			>
				{data.description}
			</p>

			<div class="mt-10 flex flex-wrap gap-3 animate-fade-up" style="animation-delay: 0.45s; animation-fill-mode: both;">
				<a
					class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-on-primary transition-all duration-200 hover:bg-primary-container hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
					href="#projects"
				>
					View my work
				</a>
				<a
					class="inline-flex items-center justify-center rounded-md border border-outline-variant px-5 py-2.5 text-sm font-medium text-on-background transition-all duration-200 hover:bg-surface-container-low hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
					href={data.cv_url}
					target="_blank"
					rel="noopener noreferrer"
				>
					Download resume
				</a>
			</div>
		</div>

		{#if hasStack}
			<div
				class="xl:col-span-5 animate-fade-up"
				style="animation-delay: 0.35s; animation-fill-mode: both;"
			>
				<AchievementCardStack {achievements} />
			</div>
		{/if}
	</div>
</section>