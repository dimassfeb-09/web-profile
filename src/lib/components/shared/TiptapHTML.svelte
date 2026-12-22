<script lang="ts">
	// HTML di-render server-side di load (+page.server.ts) via renderBlogContent.
	let { html, className = '' }: { html: string; className?: string } = $props();
</script>

{#if html}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- admin-authored content rendered through the Tiptap schema (link protocols allowlisted) -->
<div class={className}>{@html html}</div>
{/if}