<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	interface Category {
		id?: number;
		icon: string;
		title: string;
		skills: string[];
		color_class: string;
		delay_class: string;
	}

	let { categories }: { categories: Category[] } = $props();
</script>

<section id="skills" use:reveal class="py-16 sm:py-20 scroll-mt-24">
	<div class="max-w-3xl mb-10">
		<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">
			Tech Stack
		</h2>
		<p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant leading-relaxed">
			Tools and technologies I use to build reliable web and mobile products.
		</p>
	</div>

	<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
		{#each categories as cat}
			<div class="rounded-xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface p-6">
				<h3 class="font-headline text-lg font-semibold text-slate-900 dark:text-on-background mb-3">{cat.title}</h3>
				<div class="flex flex-wrap gap-2">
					{#each cat.skills as skill}
						<span class="rounded-md bg-slate-100 dark:bg-surface-container px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-on-surface">
							{skill}
						</span>
					{/each}
				</div>
			</div>
		{/each}
	</div>
</section>