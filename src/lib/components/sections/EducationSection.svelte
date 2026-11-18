<script lang="ts">
	import { reveal } from '$lib/actions/reveal';
	import CachedImage from '$lib/components/ui/CachedImage.svelte';

	interface Activity {
		title: string;
		role: string;
		description?: string | null;
		start_date?: string | null;
		end_date?: string | null;
	}

	interface Achievement {
		id: string;
		title: string;
		slug: string;
		date?: string | null;
		description?: string | null;
	}

	interface RelatedProject {
		id: string;
		title: string;
		slug: string;
	}

	interface RelatedCertificate {
		id: string;
		title: string;
		credential_url?: string | null;
	}

	interface Education {
		id: string;
		institution: string;
		degree?: string | null;
		major?: string | null;
		start_date: string | Date;
		end_date?: string | Date | null;
		is_current: boolean;
		description?: string | null;
		logo_url?: string | null;
		location?: string | null;
		gpa?: number | null;
		activities?: Activity[];
		achievements?: Achievement[];
		projects?: RelatedProject[];
		certificates?: RelatedCertificate[];
	}

	let { educations }: { educations: Education[] } = $props();

	function formatDate(date: string | Date | null | undefined) {
		if (!date) return '';
		const d = new Date(date);
		return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
	}
</script>

{#if educations.length > 0}
	<section id="education" use:reveal class="py-16 sm:py-20 scroll-mt-24">
		<div class="mb-10 max-w-3xl">
			<h2 class="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-on-background">Education</h2>
			<p class="mt-3 text-base sm:text-lg text-slate-600 dark:text-on-surface-variant">Academic background, campus involvement, and related work.</p>
		</div>

		<div class="space-y-8">
			{#each educations as edu}
				<div class="rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface p-6 sm:p-8">
					<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
						<div class="flex items-start gap-4">
							{#if edu.logo_url}
								<div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface p-1">
									<CachedImage src={edu.logo_url} alt={edu.institution} class="h-full w-full object-contain" />
								</div>
							{/if}
							<div>
								<h3 class="font-headline text-xl font-semibold text-slate-900 dark:text-on-background">{edu.institution}</h3>
								<p class="mt-1 text-sm text-slate-600 dark:text-on-surface-variant">
									{edu.degree}{edu.major ? ` in ${edu.major}` : ''}
									{#if edu.gpa}
										<span class="ml-2 border-l border-slate-200 dark:border-outline-variant pl-2">GPA {Number(edu.gpa).toFixed(2)}</span>
									{/if}
								</p>
							</div>
						</div>
						<div class="text-sm text-slate-500 dark:text-on-surface-variant sm:text-right">
							<div>{formatDate(edu.start_date)} - {edu.is_current ? 'Present' : formatDate(edu.end_date)}</div>
							{#if edu.location}<div class="mt-1">{edu.location}</div>{/if}
						</div>
					</div>

					{#if edu.description}
						<p class="mt-5 text-sm leading-7 text-slate-600 dark:text-on-surface-variant">{edu.description}</p>
					{/if}

					<div class="mt-6 grid grid-cols-1 gap-6 border-t border-slate-200 dark:border-outline-variant pt-6 md:grid-cols-2">
						{#if edu.activities && edu.activities.length > 0}
							<div>
								<h4 class="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-on-surface-variant">Activities</h4>
								<div class="space-y-3">
									{#each edu.activities as act}
										<div>
											<p class="text-sm font-medium text-slate-900 dark:text-on-background">{act.title}</p>
											<p class="text-xs text-slate-500 dark:text-on-surface-variant">{act.role}{#if act.start_date} ({formatDate(act.start_date)} - {act.end_date ? formatDate(act.end_date) : 'Present'}){/if}</p>
											{#if act.description}<p class="mt-1 text-xs leading-5 text-slate-500 dark:text-on-surface-variant">{act.description}</p>{/if}
										</div>
									{/each}
								</div>
							</div>
						{/if}

						{#if edu.achievements && edu.achievements.length > 0}
							<div>
								<h4 class="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-on-surface-variant">Awards</h4>
								<div class="flex flex-wrap gap-2">
									{#each edu.achievements as ach}
										<a href={`/achievements/${ach.slug}`} class="rounded-lg border border-slate-200 dark:border-outline-variant px-3 py-2 text-xs font-medium text-slate-700 dark:text-on-surface transition-colors hover:border-primary/40 hover:text-primary">
											{ach.title}
										</a>
									{/each}
								</div>
							</div>
						{/if}

						{#if edu.projects && edu.projects.length > 0}
							<div>
								<h4 class="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-on-surface-variant">Projects</h4>
								<div class="flex flex-wrap gap-2">
									{#each edu.projects as proj}
										<a href={`/projects/${proj.slug}`} class="rounded-lg border border-slate-200 dark:border-outline-variant px-3 py-2 text-xs font-medium text-slate-700 dark:text-on-surface transition-colors hover:border-primary/40 hover:text-primary">
											{proj.title}
										</a>
									{/each}
								</div>
							</div>
						{/if}

						{#if edu.certificates && edu.certificates.length > 0}
							<div>
								<h4 class="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-on-surface-variant">Certificates</h4>
								<div class="flex flex-wrap gap-2">
									{#each edu.certificates as cert}
										<a href={cert.credential_url || '#'} target="_blank" rel="noopener noreferrer" class="rounded-lg border border-slate-200 dark:border-outline-variant px-3 py-2 text-xs font-medium text-slate-700 dark:text-on-surface transition-colors hover:border-primary/40 hover:text-primary">
											{cert.title}
										</a>
									{/each}
								</div>
							</div>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	</section>
{/if}