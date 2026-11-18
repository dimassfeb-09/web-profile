<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import AchievementCard from '../ui/AchievementCard.svelte';

	interface Achievement {
		id: string;
		slug: string;
		title: string;
		description: string;
		image_url: string | null;
		image_hash?: string | null;
		date: string | Date | null;
	}

	let { achievements }: { achievements: Achievement[] } = $props();
</script>

{#if achievements.length > 0}
	<section use:reveal class="py-16 sm:py-20 scroll-mt-24">
		<div class="mb-10 max-w-3xl">
			<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">Achievements</h2>
			<p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant">Recognition and milestones from competitions, community work, and delivery.</p>
		</div>
		<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
			{#each achievements as achievement}
				<AchievementCard
					slug={achievement.slug}
					title={achievement.title}
					description={achievement.description}
					imageUrl={achievement.image_url}
					imageHash={achievement.image_hash}
					date={achievement.date || ''}
				/>
			{/each}
		</div>
	</section>
{/if}