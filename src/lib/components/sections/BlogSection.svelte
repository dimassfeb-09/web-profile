<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import { ArrowRight, Calendar } from 'lucide-svelte';
	import type { BlogSummary } from '$lib/server/repositories/blog.repository';

	let { blogs }: { blogs: BlogSummary[] } = $props();

	const displayedBlogs = $derived(blogs.slice(0, 3));
</script>

{#if displayedBlogs.length > 0}
	<section use:reveal class="py-16 sm:py-20 scroll-mt-24">
		<div class="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div class="max-w-2xl">
				<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">Latest Writing</h2>
				<p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant">Notes on engineering, design, and product development.</p>
			</div>
			<a href="/blog" class="hidden items-center gap-2 text-sm font-semibold text-primary transition-colors hover:text-primary-container sm:inline-flex">
				View all posts
				<ArrowRight class="h-4 w-4" />
			</a>
		</div>

		<div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
			{#each displayedBlogs as blog}
				<a href={`/blog/${blog.slug}`} class="group flex h-full flex-col rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
					<div class="mb-4 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-on-surface-variant">
						<Calendar class="h-3.5 w-3.5" />
						{blog.published_at ? new Date(blog.published_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Recent post'}
					</div>
					<h3 class="font-headline text-xl font-semibold text-slate-900 dark:text-on-background transition-colors group-hover:text-primary">{blog.title}</h3>
					<p class="mt-3 flex-1 text-sm leading-6 text-slate-600 dark:text-on-surface-variant line-clamp-3">{blog.excerpt || 'Read more to explore this article.'}</p>
					<div class="mt-5 flex items-center gap-1.5 text-sm font-medium text-primary">
						Read article
						<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1" />
					</div>
				</a>
			{/each}
		</div>

		<div class="mt-8 sm:hidden">
			<a href="/blog" class="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-container">
				View all posts
				<ArrowRight class="h-4 w-4" />
			</a>
		</div>
	</section>
{/if}