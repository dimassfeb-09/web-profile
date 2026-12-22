/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { defineConfig } from 'vite';

export default defineConfig({
	envPrefix: ['VITE_', 'PUBLIC_'],
	plugins: [
		enhancedImages(),
		tailwindcss(),
		sveltekit({
			// Deprecated in SvelteKit 3.6 in favour of #lib subpath imports;
			// kept until the codebase-wide $lib -> #lib migration.
			alias: {
				'$lib': 'src/lib'
			},
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter({
				images: {
					sizes: [640, 828, 1200, 1920, 3840],
					formats: ['image/avif', 'image/webp'],
					minimumCacheTTL: 604800, // 7 days — images are immutable via hash-based cache busting
					domains: ['atgnqunmelvquqdwkmnq.supabase.co', 'lh3.googleusercontent.com']
				}
			})
		})
	],
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
});
