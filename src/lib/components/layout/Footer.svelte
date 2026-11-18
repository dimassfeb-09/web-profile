<script lang="ts">
	import SocialIcon from '../ui/SocialIcon.svelte';

	let {
		data,
	}: {
		data?: {
			linkedin_url?: string;
			github_url?: string;
			instagram_url?: string;
			twitter_url?: string;
		};
	} = $props();
</script>

<footer class="border-t border-slate-200 dark:border-outline-variant bg-white dark:bg-surface">
	<div class="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-10 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
			<p class="text-sm text-slate-500 dark:text-on-surface-variant">© {new Date().getFullYear()} Dimas Febriyanto.</p>
			<nav aria-label="Footer navigation" class="flex flex-wrap gap-5 text-sm font-medium text-slate-600 dark:text-on-surface-variant">
				<a class="transition-colors hover:text-primary" href="/blog">Blog</a>
				<a class="transition-colors hover:text-primary" href="/#projects">Projects</a>
				<a class="transition-colors hover:text-primary" href="/#contact">Contact</a>
			</nav>
		</div>
		<nav aria-label="Social media links" class="flex flex-wrap gap-4 text-sm font-medium text-slate-600 dark:text-on-surface-variant">
			{#if data?.github_url}
				<a class="inline-flex items-center gap-2 transition-colors hover:text-primary" href={data.github_url} target="_blank" rel="noopener noreferrer me" aria-label="GitHub">
					<SocialIcon platform="github" className="h-4 w-4" />
					GitHub
				</a>
			{/if}
			{#if data?.linkedin_url}
				<a class="inline-flex items-center gap-2 transition-colors hover:text-primary" href={data.linkedin_url} target="_blank" rel="noopener noreferrer me" aria-label="LinkedIn">
					<SocialIcon platform="linkedin" className="h-4 w-4" />
					LinkedIn
				</a>
			{/if}
			{#if data?.instagram_url}
				<a class="inline-flex items-center gap-2 transition-colors hover:text-primary" href={data.instagram_url} target="_blank" rel="noopener noreferrer me" aria-label="Instagram">
					<SocialIcon platform="instagram" className="h-4 w-4" />
					Instagram
				</a>
			{/if}
			{#if data?.twitter_url}
				<a class="inline-flex items-center gap-2 transition-colors hover:text-primary" href={data.twitter_url} target="_blank" rel="noopener noreferrer me" aria-label="Twitter">
					<SocialIcon platform="twitter" className="h-4 w-4" />
					Twitter
				</a>
			{/if}
		</nav>
	</div>
</footer>