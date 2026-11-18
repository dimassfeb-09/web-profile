<script lang="ts">
	import { Moon, Sun } from 'lucide-svelte';
	import { theme } from '$lib/theme.svelte';

	let { className = '' }: { className?: string } = $props();
</script>

<button
	type="button"
	onclick={(e) => theme.toggle(e, e.currentTarget)}
	class="flex items-center justify-center w-10 h-10 rounded-full hover:bg-slate-100 dark:bg-surface-container text-slate-800 dark:text-on-surface transition-colors focus:outline-none {className}"
	aria-label={theme.dark ? 'Switch to light mode' : 'Switch to dark mode'}
	title={theme.dark ? 'Light mode' : 'Dark mode'}
>
	{#if theme.dark}
		<Sun class="w-5 h-5" />
	{:else}
		<Moon class="w-5 h-5" />
	{/if}
</button>
