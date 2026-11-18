<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import CachedImage from '$lib/components/ui/CachedImage.svelte';

	interface Certificate {
		id?: string;
		title: string;
		issuer: string;
		issue_date: string | Date | null;
		credential_url: string | null;
		image_url: string | null;
	}

	let { certificates }: { certificates: Certificate[] } = $props();

	let selectedImage = $state<string | null>(null);

	function formatDate(dateValue: string | Date | null) {
		if (!dateValue) return '';
		const date = new Date(dateValue);
		return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
	}
</script>

{#if certificates.length > 0}
	<section use:reveal class="py-16 sm:py-20 scroll-mt-24">
		<div class="mb-10 max-w-3xl">
			<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">Certificates</h2>
			<p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant">Professional certifications and continuous learning.</p>
		</div>

		<div class="grid grid-cols-1 gap-4">
			{#each certificates as cert}
				<div class="flex flex-col gap-4 rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
					<div class="flex items-center gap-4">
						<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
							<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" /></svg>
						</div>
						<div>
							<h3 class="font-headline text-base font-semibold text-slate-900 dark:text-on-background">{cert.title}</h3>
							<p class="mt-1 text-sm text-slate-500 dark:text-on-surface-variant">{cert.issuer} • {formatDate(cert.issue_date)}</p>
						</div>
					</div>

					<div class="flex items-center gap-3 sm:gap-5">
						{#if cert.image_url}
							<button class="text-sm font-medium text-primary transition-colors hover:text-primary-container" onclick={() => (selectedImage = cert.image_url)}>
								Preview
							</button>
						{/if}
						{#if cert.credential_url}
							<a class="text-sm font-medium text-primary transition-colors hover:text-primary-container" href={cert.credential_url} target="_blank" rel="noopener noreferrer">
								Verify
							</a>
						{/if}
					</div>
				</div>
			{/each}
		</div>

		{#if selectedImage}
			<div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" role="button" tabindex="0" onclick={(e) => { if (e.target === e.currentTarget) selectedImage = null; }} onkeydown={(e) => { if (e.key === 'Escape') selectedImage = null; }}>
				<button class="absolute right-4 top-4 text-white/80 transition-colors hover:text-white" aria-label="Close" onclick={() => (selectedImage = null)}>
					<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
				</button>
				<div class="max-h-[85vh] max-w-5xl">
					<CachedImage src={selectedImage} alt="Certificate preview" class="max-h-[85vh] w-auto rounded-lg object-contain shadow-2xl" priority />
				</div>
			</div>
		{/if}
	</section>
{/if}