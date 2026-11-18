<script lang="ts">
	interface Role {
		role: string;
		start_date: string | Date;
		end_date: string | Date | null;
		description: string[];
		tags?: string[];
	}

	let { company, roles }: { company: string; roles: Role[] } = $props();

	let expandedRoles = $state<Record<number, boolean>>({});

	function toggleExpand(idx: number) {
		expandedRoles = { ...expandedRoles, [idx]: !expandedRoles[idx] };
	}

	function formatDate(dateValue: string | Date | null) {
		if (!dateValue) return 'Present';
		const date = new Date(dateValue);
		return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
	}
</script>

<div class="rounded-2xl border border-slate-200 dark:border-outline-variant bg-white dark:bg-surface p-6 sm:p-8">
	<div class="mb-8 flex items-center gap-4">
		<div class="h-10 w-1 rounded-full bg-primary"></div>
		<h3 class="font-headline text-2xl font-semibold text-slate-900 dark:text-on-background">{company}</h3>
	</div>

	<div class="space-y-10">
		{#each roles as item, idx}
			{@const bullets = item.description.slice(1)}
			{@const isExpanded = !!expandedRoles[idx]}
			{@const visibleCount = 3}
			{@const hasMoreBullets = bullets.length > visibleCount}
			{@const renderedBullets = hasMoreBullets && !isExpanded ? bullets.slice(0, visibleCount) : bullets}

			<div class="relative pl-0 sm:pl-8">
				{#if roles.length > 1}
					<div class="absolute left-0 top-2 hidden h-full w-px bg-slate-200 dark:bg-surface-container-high sm:block"></div>
					<div class="absolute left-[-4px] top-2 hidden h-2.5 w-2.5 rounded-full bg-primary sm:block"></div>
				{/if}

				<div class="mb-4">
					<h4 class="font-headline text-lg font-semibold text-slate-900 dark:text-on-background">{item.role}</h4>
					<p class="mt-1 text-sm text-slate-500 dark:text-on-surface-variant">{formatDate(item.start_date)} - {formatDate(item.end_date)}</p>
				</div>

				{#if item.description.length > 0}
					<p class="text-slate-600 dark:text-on-surface-variant leading-7">{item.description[0]}</p>
				{/if}

				{#if item.description.length > 1}
					<ul class="mt-4 space-y-2 text-slate-600 dark:text-on-surface-variant">
						{#each renderedBullets as point}
							<li class="flex gap-2">
								<span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"></span>
								<span>{point}</span>
							</li>
						{/each}
					</ul>

					{#if hasMoreBullets}
						<button onclick={() => toggleExpand(idx)} class="mt-3 text-sm font-medium text-primary transition-colors hover:text-primary-container">
							{isExpanded ? 'Show less' : `Show all (${bullets.length})`}
						</button>
					{/if}
				{/if}

				{#if item.tags && item.tags.length > 0}
					<div class="mt-4 flex flex-wrap gap-2">
						{#each item.tags as tag}
							<span class="rounded-md bg-slate-100 dark:bg-surface-container px-2 py-1 text-xs font-medium text-slate-600 dark:text-on-surface-variant">{tag}</span>
						{/each}
					</div>
				{/if}
			</div>
		{/each}
	</div>
</div>