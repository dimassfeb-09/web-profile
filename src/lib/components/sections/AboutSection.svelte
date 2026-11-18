<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	let { data }: { data: { headline: string; paragraphs: string[] } } = $props();
</script>

<section id="about" use:reveal class="py-16 sm:py-20 scroll-mt-24">
	<div class="max-w-3xl">
		<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">
			{data.headline}
		</h2>
		<div class="mt-6 space-y-5">
			{#each data.paragraphs as para, index}
				<p class="font-body leading-relaxed {index === 0 ? 'text-lg text-slate-800 dark:text-on-surface' : 'text-base text-slate-600 dark:text-on-surface-variant'}">
					{para}
				</p>
			{/each}
		</div>
	</div>
</section>