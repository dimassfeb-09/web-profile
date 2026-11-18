<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import { ExternalLink, Mail } from 'lucide-svelte';
	import SocialIcon from '../ui/SocialIcon.svelte';

	interface ContactData {
		headline: string;
		description: string;
		email: string;
		linkedin_url: string;
		github_url?: string;
		instagram_url?: string;
		twitter_url?: string;
	}

	let { data }: { data: ContactData } = $props();
</script>

<section id="contact" use:reveal class="py-16 sm:py-20 scroll-mt-24">
	<div class="mx-auto max-w-3xl text-center">
		<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">
			{data.headline}
		</h2>
		<p class="mt-4 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant leading-relaxed">
			{data.description}
		</p>

		<div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
			<a
				class="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-container focus:outline-none focus:ring-2 focus:ring-primary/30"
				href={`mailto:${data.email}`}
			>
				Send Email
			</a>
			<a
				class="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-outline px-6 py-3 text-sm font-semibold text-slate-900 dark:text-on-background transition-colors hover:bg-slate-50 dark:bg-surface-container-low"
				href={data.linkedin_url}
				target="_blank"
				rel="noopener noreferrer me"
			>
				LinkedIn
				<ExternalLink class="h-4 w-4" />
			</a>
		</div>

		<p class="mt-6 text-sm text-slate-500 dark:text-on-surface-variant">
			{data.email}
		</p>

		<div class="mt-8 flex items-center justify-center gap-3">
			{#if data.github_url}
				<a class="rounded-lg border border-slate-200 dark:border-outline-variant p-3 text-slate-600 dark:text-on-surface-variant transition-colors hover:text-primary hover:border-primary/40" href={data.github_url} target="_blank" rel="noopener noreferrer me" aria-label="GitHub">
					<SocialIcon platform="github" className="h-5 w-5" />
				</a>
			{/if}
			{#if data.linkedin_url}
				<a class="rounded-lg border border-slate-200 dark:border-outline-variant p-3 text-slate-600 dark:text-on-surface-variant transition-colors hover:text-primary hover:border-primary/40" href={data.linkedin_url} target="_blank" rel="noopener noreferrer me" aria-label="LinkedIn">
					<SocialIcon platform="linkedin" className="h-5 w-5" />
				</a>
			{/if}
			{#if data.instagram_url}
				<a class="rounded-lg border border-slate-200 dark:border-outline-variant p-3 text-slate-600 dark:text-on-surface-variant transition-colors hover:text-primary hover:border-primary/40" href={data.instagram_url} target="_blank" rel="noopener noreferrer me" aria-label="Instagram">
					<SocialIcon platform="instagram" className="h-5 w-5" />
				</a>
			{/if}
			{#if data.twitter_url}
				<a class="rounded-lg border border-slate-200 dark:border-outline-variant p-3 text-slate-600 dark:text-on-surface-variant transition-colors hover:text-primary hover:border-primary/40" href={data.twitter_url} target="_blank" rel="noopener noreferrer me" aria-label="Twitter">
					<SocialIcon platform="twitter" className="h-5 w-5" />
				</a>
			{/if}
		</div>
	</div>
</section>