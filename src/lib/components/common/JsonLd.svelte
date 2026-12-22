<script lang="ts">
	let { schema }: { schema: Record<string, unknown> | Record<string, unknown>[] } = $props();
</script>

<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD, '<' escaped below -->
	{@html `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`}
</svelte:head>