<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import CachedImage from '$lib/components/ui/CachedImage.svelte';
	import { ArrowUpRight, Award, Eye, X, ZoomIn } from 'lucide-svelte';

	interface Certificate {
		id?: string;
		title: string;
		issuer: string;
		issue_date: string | Date | null;
		credential_url: string | null;
		image_url: string | null;
		image_hash?: string | null;
	}

	let { certificates }: { certificates: Certificate[] } = $props();

	let selectedImage = $state<string | null>(null);
	let selectedTitle = $state<string>('');

	function openPreview(url: string, title: string) {
		selectedImage = url;
		selectedTitle = title;
	}

	function closePreview() {
		selectedImage = null;
		selectedTitle = '';
	}

	function formatDate(dateValue: string | Date | null) {
		if (!dateValue) return '';
		const date = new Date(dateValue);
		return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && selectedImage) closePreview();
	}}
/>

{#if certificates.length > 0}
	<section use:reveal class="py-16 sm:py-20 scroll-mt-24">
		<div class="mb-10 max-w-3xl">
			<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">Certificates</h2>
			<p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant">Professional certifications and continuous learning.</p>
		</div>

		<div class="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
			{#each certificates as cert (cert.id || cert.title)}
				<article class="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
					{#if cert.image_url}
						<button
							type="button"
							onclick={() => openPreview(cert.image_url!, cert.title)}
							aria-label={`Preview ${cert.title} certificate`}
							class="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-surface-container cursor-zoom-in text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
						>
							<CachedImage
								src={cert.image_url}
								hash={cert.image_hash}
								alt={`${cert.title} certificate from ${cert.issuer}`}
								class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
								width={640}
								height={400}
								sizes="(min-width: 1280px) 400px, (min-width: 768px) 46vw, calc(100vw - 48px)"
							/>
							<span class="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 font-label text-[11px] font-medium text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
								<ZoomIn class="h-3 w-3" />
								Preview
							</span>
						</button>
					{:else}
						<div class="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 bg-slate-50 dark:bg-surface-container text-primary/70">
							<div class="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
								<Award class="h-6 w-6" />
							</div>
							<span class="font-label text-xs font-medium text-slate-500 dark:text-on-surface-variant">{cert.issuer}</span>
						</div>
					{/if}

					<div class="flex flex-1 flex-col p-5 sm:p-6">
						<div class="flex items-center justify-between gap-2">
							<span class="truncate rounded-md bg-slate-100 dark:bg-surface-container px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-on-surface-variant">
								{cert.issuer}
							</span>
							{#if formatDate(cert.issue_date)}
								<span class="shrink-0 text-xs text-slate-500 dark:text-on-surface-variant">
									{formatDate(cert.issue_date)}
								</span>
							{/if}
						</div>

						<h3 class="mt-3 font-headline text-lg font-semibold text-slate-900 dark:text-on-background line-clamp-2">
							{cert.title}
						</h3>

						{#if cert.image_url || cert.credential_url}
							<div class="mt-auto flex items-center justify-between gap-3 pt-5">
								{#if cert.image_url}
									<button
										type="button"
										onclick={() => openPreview(cert.image_url!, cert.title)}
										class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-on-surface-variant transition-colors hover:text-primary"
									>
										<Eye class="h-4 w-4" />
										Preview
									</button>
								{/if}
								{#if cert.credential_url}
									<a
										class="ml-auto inline-flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-on-primary"
										href={cert.credential_url}
										target="_blank"
										rel="noopener noreferrer"
									>
										Verify
										<ArrowUpRight class="h-3.5 w-3.5" />
									</a>
								{/if}
							</div>
						{/if}
					</div>
				</article>
			{/each}
		</div>

		{#if selectedImage}
			<div
				class="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
				role="dialog"
				aria-modal="true"
				aria-label={selectedTitle ? `${selectedTitle} preview` : 'Certificate preview'}
			>
				<button
					type="button"
					class="absolute inset-0 h-full w-full cursor-default"
					aria-label="Close preview"
					onclick={closePreview}
				></button>
				<button
					type="button"
					class="absolute right-4 top-4 z-10 rounded-full bg-black/50 p-2 text-white/85 transition-colors hover:bg-black/75 hover:text-white"
					aria-label="Close"
					onclick={closePreview}
				>
					<X class="h-6 w-6" />
				</button>
				<div class="relative z-10 max-h-[85vh] max-w-5xl">
					<CachedImage src={selectedImage} alt={selectedTitle || 'Certificate preview'} class="max-h-[85vh] w-auto rounded-lg object-contain shadow-2xl" priority />
				</div>
			</div>
		{/if}
	</section>
{/if}