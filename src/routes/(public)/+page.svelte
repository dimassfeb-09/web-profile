<script lang="ts">
	import type { PageProps } from './$types';
	import HeroSection from '$lib/components/sections/HeroSection.svelte';
	import AboutSection from '$lib/components/sections/AboutSection.svelte';
	import SkillsSection from '$lib/components/sections/SkillsSection.svelte';
	import ExperienceSection from '$lib/components/sections/ExperienceSection.svelte';
	import ProjectsSection from '$lib/components/sections/ProjectsSection.svelte';
	import EducationSection from '$lib/components/sections/EducationSection.svelte';
	import AchievementSection from '$lib/components/sections/AchievementSection.svelte';
	import CertificatesSection from '$lib/components/sections/CertificatesSection.svelte';
	import BlogSection from '$lib/components/sections/BlogSection.svelte';
	import ContactSection from '$lib/components/sections/ContactSection.svelte';
	import JsonLd from '$lib/components/common/JsonLd.svelte';

	let { data }: PageProps = $props();

	import { HOME_URL, PERSON_ID, WEBSITE_ID, DEFAULT_OG_IMAGE } from '$lib/seo';

	const title = $derived('Dimas Febriyanto — ' + data.homeData.subheadline);
	const description = $derived(data.homeData.description.trim() || 'Portfolio of Dimas Febriyanto, Full-Stack Developer and Mobile Engineer.');
	const sameAs = $derived([data.footerData?.linkedin_url, data.footerData?.github_url]
		.filter((url): url is string => Boolean(url && url.startsWith('https://'))));
	const profileSchema = $derived({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'ProfilePage',
				'@id': HOME_URL + '#webpage',
				url: HOME_URL,
				name: title,
				description,
				isPartOf: { '@id': WEBSITE_ID },
				mainEntity: { '@id': PERSON_ID },
				inLanguage: 'en'
			},
			{
				'@type': 'Person',
				'@id': PERSON_ID,
				name: 'Dimas Febriyanto',
				alternateName: 'dimassfeb',
				url: HOME_URL,
				jobTitle: data.homeData.subheadline,
				description,
				sameAs
			},
			{
				'@type': 'WebSite',
				'@id': WEBSITE_ID,
				url: HOME_URL,
				name: 'Dimas Febriyanto',
				alternateName: 'dimassfeb',
				author: { '@id': PERSON_ID }
			}
		]
	});

	// SSR homepage: all sections arrive in `data.sections` from +page.server.ts,
	// so the initial HTML already contains the full content — no client-side
	// /api/section/* fetch, no shimmer placeholders for crawlers / agents.
	// (The old SectionLoader + IntersectionObserver lazy load is gone on purpose:
	// that is what made curl / search indexers only see Hero + About + Skills.)
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={HOME_URL} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={HOME_URL} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:site_name" content="Dimas Febriyanto" />
	<meta property="og:image" content={DEFAULT_OG_IMAGE} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Dimas Febriyanto — Developer Portfolio" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={DEFAULT_OG_IMAGE} />
</svelte:head>

<JsonLd schema={profileSchema} />

<main class="mx-auto max-w-7xl px-6 py-12 sm:px-8 lg:px-12 flex flex-col gap-20 sm:gap-24 lg:gap-32 pb-20">
	<HeroSection data={data.homeData} achievements={data.sections.achievements as any} />

	{#each data.visibleSections as section}
		{@const key = section.section_key}
		<div id={key}>
			{#if key === 'about'}
				{#if data.aboutData}
					<AboutSection data={data.aboutData} />
				{/if}
			{:else if key === 'contact'}
				{#if data.contactData}
					<ContactSection data={data.contactData} />
				{/if}
			{:else if key === 'skills'}
				<SkillsSection categories={data.skillsData as any} />
			{:else if data.failedSections.includes(key)}
				<div class="flex flex-col items-center justify-center gap-4 rounded-xl border border-neutral-800 bg-neutral-900/40 px-6 py-12 text-center">
					<p class="text-neutral-400">Gagal memuat bagian ini. Coba lagi.</p>
					<button
						onclick={() => location.reload()}
						class="rounded-lg bg-neutral-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700"
					>
						Coba lagi
					</button>
				</div>
			{:else if key === 'experience'}
				<ExperienceSection experiences={data.sections.experience as any} />
			{:else if key === 'projects'}
				<ProjectsSection initialProjects={data.sections.projects as any} />
			{:else if key === 'education'}
				<EducationSection educations={data.sections.education as any} />
			{:else if key === 'achievements'}
				<AchievementSection achievements={data.sections.achievements as any} />
			{:else if key === 'certificates'}
				<CertificatesSection certificates={data.sections.certificates as any} />
			{:else if key === 'blog'}
				<BlogSection blogs={data.sections.blog as any} />
			{/if}
		</div>
	{/each}
</main>
