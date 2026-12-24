<script lang="ts">
	import { goto } from '$app/navigation';
	import { onDestroy } from 'svelte';

	let email = $state('');
	let password = $state('');
	let showPassword = $state(false);
	let error = $state('');
	let isLoading = $state(false);
	let retryAfter = $state(0);
	let timer: ReturnType<typeof setInterval> | null = null;

	function startCountdown(seconds: number) {
		retryAfter = seconds;
		if (timer) clearInterval(timer);
		timer = setInterval(() => {
			retryAfter -= 1;
			if (retryAfter <= 0 && timer) {
				clearInterval(timer);
				timer = null;
			}
		}, 1000);
	}

	onDestroy(() => {
		if (timer) clearInterval(timer);
	});

	function formatRetry(seconds: number) {
		const m = Math.floor(seconds / 60);
		const s = seconds % 60;
		return m > 0 ? `${m}m ${s}s` : `${s}s`;
	}

	async function handleLogin(event: SubmitEvent) {
		event.preventDefault();
		if (isLoading || retryAfter > 0) return;
		isLoading = true;
		error = '';

		try {
			const res = await fetch('/api/auth/login', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, password })
			});

			const data = await res.json();

			if (res.ok) {
				goto('/admin/dashboard');
			} else {
				if (res.status === 429) {
					const headerRetry = parseInt(res.headers.get('Retry-After') ?? '900', 10);
					startCountdown(Number.isFinite(headerRetry) ? headerRetry : 900);
				}
				error = data.message || 'Login failed';
			}
		} catch {
			error = 'An error occurred. Please try again.';
		} finally {
			isLoading = false;
		}
	}

</script>

<svelte:head>
	<title>Admin sign in | Dimas Febriyanto</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="min-h-svh flex flex-col bg-surface-container-low text-on-surface">
	<header class="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-12">
		<div class="flex items-center gap-3">
			<div aria-hidden="true" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-on-surface text-sm font-headline font-bold tracking-tight text-surface">
				DF
			</div>
			<div>
				<p class="font-headline text-sm font-bold leading-tight">Dimas Febriyanto</p>
				<p class="mt-1 text-xs text-on-surface-variant">Portfolio CMS</p>
			</div>
		</div>
		<a href="/" class="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
			<span aria-hidden="true" class="material-symbols-outlined text-lg">arrow_back</span>
			Back to portfolio
		</a>
	</header>

	<main class="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:py-16">
		<div class="w-full max-w-[420px]">
			<section aria-labelledby="login-title" class="rounded-2xl border border-outline-variant bg-surface p-6 shadow-sm sm:p-9">
				<div class="mb-8">
					<h1 id="login-title" class="font-headline text-[26px] font-bold leading-tight tracking-tight">Admin sign in</h1>
					<p class="mt-2 text-sm leading-relaxed text-on-surface-variant">
						Sign in to manage your portfolio.
					</p>
				</div>

				<form onsubmit={handleLogin} aria-busy={isLoading} class="space-y-5">
					<div>
						<label for="email" class="mb-2 font-body text-sm font-medium tracking-normal text-on-surface">Email address</label>
						<input
							id="email"
							name="email"
							type="email"
							placeholder="you@example.com"
							autocomplete="username"
							bind:value={email}
							required
							disabled={isLoading || retryAfter > 0}
							class="h-12 w-full rounded-lg border border-outline-variant bg-surface px-3.5 text-base text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
						/>
					</div>

					<div>
						<label for="password" class="mb-2 font-body text-sm font-medium tracking-normal text-on-surface">Password</label>
						<div class="relative">
							<input
								id="password"
								name="password"
								type={showPassword ? 'text' : 'password'}
								placeholder="Enter your password"
								autocomplete="current-password"
								bind:value={password}
								required
								disabled={isLoading || retryAfter > 0}
								class="h-12 w-full rounded-lg border border-outline-variant bg-surface py-3 pl-3.5 pr-20 text-base text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
							/>
							<button
								type="button"
								onclick={() => (showPassword = !showPassword)}
								aria-label={showPassword ? 'Hide password' : 'Show password'}
								aria-controls="password"
								class="absolute inset-y-1 right-1 flex items-center justify-center rounded-md px-3 text-xs font-semibold text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-2 focus-visible:outline-primary"
							>
								{showPassword ? 'Hide' : 'Show'}
							</button>
						</div>
					</div>

					{#if error}
						<div class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-relaxed text-red-800 dark:border-red-400/30 dark:bg-red-950/40 dark:text-red-200">
							<p role="alert">{error}</p>
							{#if retryAfter > 0}
								<p class="mt-1 text-xs font-medium">Try again in {formatRetry(retryAfter)}.</p>
							{/if}
						</div>
					{/if}

					<button
						type="submit"
						disabled={isLoading || retryAfter > 0}
						class="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
					>
						{#if isLoading}
							<span aria-hidden="true" class="h-4 w-4 rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none"></span>
							Signing in...
						{:else if retryAfter > 0}
							Try again in {formatRetry(retryAfter)}
						{:else}
							Sign in
						{/if}
					</button>
				</form>
			</section>
			<p class="mt-5 flex items-center justify-center gap-2 text-center text-xs leading-relaxed text-on-surface-variant">
				<span aria-hidden="true" class="material-symbols-outlined text-base">lock</span>
				Restricted to authorized administrators.
			</p>
		</div>
	</main>

	<footer class="px-5 pb-6 text-center text-xs text-on-surface-variant sm:px-8">
		&copy; {new Date().getFullYear()} Dimas Febriyanto
	</footer>
</div>
