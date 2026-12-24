<script lang="ts">
	import { Calendar, ChevronRight } from 'lucide-svelte';
	import type { BlogSummary } from '$lib/server/repositories/blog.repository';
	let { blogs }: { blogs: BlogSummary[] } = $props();
</script>

<div class="space-y-12">
	<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
		{#each blogs as blog}
			<a
				href={`/blog/${blog.slug}`}
				class="group flex flex-col bg-surface-container-low border border-outline-variant/10 rounded-[2.5rem] p-8 hover:bg-surface-container-high transition-all duration-500 hover:-translate-y-2"
			>
				<div class="flex items-center gap-2 text-xs font-bold text-primary mb-4">
					<Calendar class="w-3 h-3" />
					{blog.published_at
						? new Date(blog.published_at).toLocaleDateString('en-US', {
								year: 'numeric',
								month: 'long',
								day: 'numeric',
							})
						: 'Draft'}
				</div>
				<h2 class="font-headline text-2xl font-bold text-on-surface mb-4 group-hover:text-primary transition-colors">
					{blog.title}
				</h2>
				<p class="font-body text-on-surface-variant text-sm line-clamp-3 mb-8 flex-grow">
					{blog.excerpt || 'Read the full story to learn more...'}
				</p>
				<div class="flex items-center gap-2 text-primary font-bold text-sm tracking-wide">
					Read Article
					<ChevronRight class="w-4 h-4 group-hover:translate-x-1 transition-transform" />
				</div>
			</a>
		{/each}

	</div>
</div>
