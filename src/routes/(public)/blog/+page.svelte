<script lang="ts">
	import type { PageProps } from './$types';
	import BlogScrollArea from '$lib/components/blog/BlogScrollArea.svelte';
	import JsonLd from '$lib/components/common/JsonLd.svelte';
	import { SITE_URL, blogPagePath } from '$lib/seo';
	import BackButton from '$lib/components/common/BackButton.svelte';

	let { data }: PageProps = $props();

	const canonical = $derived(SITE_URL + blogPagePath(data.page));
	const title = $derived(`Blog & Insights${data.page > 1 ? ` — Page ${data.page}` : ''} | Dimas Febriyanto`);
	const blogSchema = {
		'@context': 'https://schema.org',
		'@type': 'Blog',
		'@id': 'https://www.dimassfeb.com/blog#blog',
		name: 'Blog & Insights — Dimas Febriyanto',
		url: 'https://www.dimassfeb.com/blog',
		description: 'Articles about Flutter, Golang, mobile development, and backend engineering.',
		author: {
			'@type': 'Person',
			'@id': 'https://www.dimassfeb.com/#person',
			name: 'Dimas Febriyanto',
		},
		inLanguage: 'id-ID',
	};
</script>

<svelte:head>
	<title>{title}</title>
	<meta
		name="description"
		content="Articles about Flutter, Golang, mobile development, and backend engineering by Dimas Febriyanto — Fullstack & Mobile Developer from Bekasi, Indonesia."
	/>
	<link rel="canonical" href={canonical} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={canonical} />
	<meta property="og:title" content={title} />
	<meta
		property="og:description"
		content="Articles about Flutter, Golang, mobile development, and backend engineering by Dimas Febriyanto."
	/>
	<meta property="og:site_name" content="Dimas Febriyanto" />
	<meta property="og:image" content="https://www.dimassfeb.com/og-image.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Blog & Insights — Dimas Febriyanto" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content="Articles about Flutter, Golang, mobile development, and backend engineering by Dimas Febriyanto." />
	<meta name="twitter:image" content="https://www.dimassfeb.com/og-image.png" />
</svelte:head>

<JsonLd schema={blogSchema} />

<main class="min-h-screen pt-32 pb-20 px-6 sm:px-10 max-w-7xl mx-auto">
	<div class="mb-10">
		<BackButton href="/#blog" />
	</div>
	<div class="space-y-4 mb-16">
		<h1 class="font-headline text-5xl sm:text-7xl font-bold text-on-surface">
			Blog & <span class="text-primary">Insights</span>
		</h1>
		<p class="font-body text-xl text-on-surface-variant max-w-2xl">
			Exploring web technology, design patterns, and life as a developer.
		</p>
	</div>

	{#if data.blogs.length > 0}
		<BlogScrollArea blogs={data.blogs} />
		{#if data.page > 1 || data.hasMore}
			<nav aria-label="Blog pagination" class="mt-12 flex items-center justify-center gap-6 text-sm font-semibold">
				{#if data.page > 1}
					<a class="rounded-lg border border-outline-variant px-4 py-3 text-primary" href={blogPagePath(data.page - 1)} rel="prev">Previous page</a>
				{/if}
				<span aria-current="page">Page {data.page}</span>
				{#if data.hasMore}
					<a class="rounded-lg border border-outline-variant px-4 py-3 text-primary" href={blogPagePath(data.page + 1)} rel="next">Next page</a>
				{/if}
			</nav>
		{/if}
	{:else}
		<div class="text-center py-40 bg-surface-container-low rounded-[3rem] border border-dashed border-outline-variant/20">
			<p class="font-body text-on-surface-variant italic">No stories published yet. Stay tuned!</p>
		</div>
	{/if}
</main>