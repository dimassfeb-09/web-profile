<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import ProjectCard from '../ui/ProjectCard.svelte';
	import { getProxiedImageUrl } from '$lib/utils/image-url';
	import { PROJECT_CATEGORIES } from '$lib/project-categories';

	interface Project {
		id?: string;
		title: string;
		description: string;
		image_url: string;
		image_hash?: string | null;
		features: string[];
		link_url: string;
		link_text: string;
		slug?: string;
		tech_stack?: string[];
		date?: string | Date | null;
		categories?: string[] | null;
	}

	let { initialProjects }: { initialProjects: Project[] } = $props();

	const initialSnapshot = () => initialProjects;
	let projects = $state<Project[]>(initialSnapshot());
	let offset = $state(initialSnapshot().length);
	let isLoading = $state(false);
	let hasMore = $state(true);
	let observerTarget = $state<HTMLDivElement | null>(null);
	const PAGE_SIZE = 6;

	let selectedCategory = $state<string | null>(null);
	const categoryCount = $derived((category: string) => projects.filter((p) => (p.categories || []).includes(category)).length);
	let filteredProjects = $derived.by(() => {
		if (selectedCategory === null) return projects;
		const category = selectedCategory;
		return projects.filter((p) => (p.categories || []).includes(category));
	});

	async function loadMoreProjects() {
		if (isLoading || !hasMore) return;
		isLoading = true;
		try {
			const response = await fetch(`/api/projects?limit=${PAGE_SIZE}&offset=${offset}&bypassCache=true`);
			const result = await response.json();
			if (result.status === 200 && result.data) {
				const newProjects = result.data;
				if (newProjects.length < PAGE_SIZE) hasMore = false;
				projects = [...projects, ...newProjects];
				offset += newProjects.length;
			} else {
				hasMore = false;
			}
		} catch (error) {
			console.error('Error loading more projects:', error);
			hasMore = false;
		} finally {
			isLoading = false;
		}
	}

	$effect(() => {
		if (!observerTarget) return;
		const observer = new IntersectionObserver((entries) => {
			if (entries[0].isIntersecting && hasMore) loadMoreProjects();
		}, { threshold: 0.1 });
		observer.observe(observerTarget);
		return () => observer.disconnect();
	});
</script>

<svelte:head>
	{#each projects.slice(0, 2).map((p) => getProxiedImageUrl(p.image_url, p.image_hash, 828)) as url}
		<link rel="preload" as="image" href={url} fetchpriority="high" />
	{/each}
</svelte:head>

<section id="projects" use:reveal class="py-16 sm:py-20 scroll-mt-24">
	<div class="mb-10">
		<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">Projects</h2>
		<p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant">Selected work and applications I have built.</p>
	</div>

	<div class="mb-8 flex flex-wrap gap-2">
		<button
			onclick={() => (selectedCategory = null)}
			class="rounded-full border px-4 py-2 text-sm font-medium transition-colors {selectedCategory === null ? 'border-on-background bg-on-background text-background' : 'border-slate-200 dark:border-outline-variant bg-white dark:bg-surface text-slate-600 dark:text-on-surface-variant hover:border-slate-300 dark:hover:border-outline'}"
		>
			All ({projects.length})
		</button>
		{#each PROJECT_CATEGORIES as category}
			<button
				onclick={() => (selectedCategory = selectedCategory === category ? null : category)}
				class="rounded-full border px-4 py-2 text-sm font-medium transition-colors {selectedCategory === category ? 'border-on-background bg-on-background text-background' : 'border-slate-200 dark:border-outline-variant bg-white dark:bg-surface text-slate-600 dark:text-on-surface-variant hover:border-slate-300 dark:hover:border-outline'}"
			>
				{category} ({categoryCount(category)})
			</button>
		{/each}
	</div>

	{#if filteredProjects.length === 0}
		<p class="py-10 text-center text-sm text-slate-500 dark:text-on-surface-variant">No projects in this category yet.</p>
	{:else}
		<div class="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
			{#each filteredProjects as project, i (project.id || project.slug || project.title)}
				<ProjectCard
					title={project.title}
					description={project.description}
					imageUrl={project.image_url}
					imageHash={project.image_hash}
					linkUrl={project.link_url}
					linkText={project.link_text}
					slug={project.slug}
					techStack={project.tech_stack}
					date={project.date}
					priority={i < 2}
					featured={i === 0 && filteredProjects.length >= 3}
				/>
			{/each}
		</div>
	{/if}

	<div bind:this={observerTarget} class="mt-10 flex h-16 items-center justify-center">
		{#if isLoading}
			<div class="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 dark:border-outline-variant border-t-primary"></div>
		{:else if !hasMore && projects.length > 0}
			<p class="text-sm text-slate-500 dark:text-on-surface-variant">You have reached the end.</p>
		{/if}
	</div>
</section>