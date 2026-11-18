<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import ExperienceItem from '../ui/ExperienceItem.svelte';

	interface Experience {
		id?: number;
		role: string;
		company: string;
		start_date: string | Date;
		end_date: string | Date | null;
		description: string[];
		tags?: string[];
	}

	let { experiences: initialExperiences }: { experiences: Experience[] } = $props();

	const initialSnapshot = () => initialExperiences;
	let experiences = $state<Experience[]>(initialSnapshot());
	let offset = $state(initialSnapshot().length);
	let isLoading = $state(false);
	let hasMore = $state(true);
	let observerTarget = $state<HTMLDivElement | null>(null);
	const PAGE_SIZE = 4;

	const groupedExperiences = $derived(
		experiences.reduce<{ company: string; roles: Experience[] }[]>((groups, exp) => {
			const existingGroup = groups.find((g) => g.company === exp.company);
			if (existingGroup) existingGroup.roles.push(exp);
			else groups.push({ company: exp.company, roles: [exp] });
			return groups;
		}, []),
	);

	async function loadMoreExperiences() {
		if (isLoading || !hasMore) return;
		isLoading = true;
		try {
			const response = await fetch(`/api/experience?limit=${PAGE_SIZE}&offset=${offset}`);
			const result = await response.json();
			if (result.status === 200 && result.data) {
				const newExperiences = result.data;
				if (newExperiences.length < PAGE_SIZE) hasMore = false;
				experiences = [...experiences, ...newExperiences];
				offset += newExperiences.length;
			} else {
				hasMore = false;
			}
		} catch (error) {
			console.error('Error loading more experiences:', error);
			hasMore = false;
		} finally {
			isLoading = false;
		}
	}

	$effect(() => {
		if (!observerTarget) return;
		const observer = new IntersectionObserver((entries) => {
			if (entries[0].isIntersecting && hasMore) loadMoreExperiences();
		}, { threshold: 0.1 });
		observer.observe(observerTarget);
		return () => observer.disconnect();
	});
</script>

<section id="experience" use:reveal class="py-16 sm:py-20 scroll-mt-24">
	<div class="mb-10 max-w-3xl">
		<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">Experience</h2>
		<p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant">Professional roles and impact across product and platform teams.</p>
	</div>

	<div class="space-y-6">
		{#each groupedExperiences as group}
			<ExperienceItem company={group.company} roles={group.roles} />
		{/each}
	</div>

	<div bind:this={observerTarget} class="mt-10 flex h-16 items-center justify-center">
		{#if isLoading}
			<div class="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 dark:border-outline-variant border-t-primary"></div>
		{:else if !hasMore && experiences.length > 0}
			<p class="text-sm text-slate-500 dark:text-on-surface-variant">End of experience list.</p>
		{/if}
	</div>
</section>