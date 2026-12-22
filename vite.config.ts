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

			// Nonce-based CSP: SvelteKit stamps its inline scripts/styles with a
			// per-request nonce, so script-src needs no 'unsafe-inline'.
			// (JSON-LD blocks are data, not executable script.)
			csp: {
				mode: 'nonce',
				directives: {
					'default-src': ['self'],
					'script-src': ['self', 'https://www.googletagmanager.com'],
					'style-src': ['self', 'unsafe-inline'],
					'font-src': ['self'],
					'img-src': [
						'self',
						'data:',
						'blob:',
						'https://atgnqunmelvquqdwkmnq.supabase.co',
						'https://*.supabase.co',
						'https://*.supabase.in',
						'https://lh3.googleusercontent.com',
						'https://*.giphy.com'
					],
					'connect-src': [
						'self',
						'https://atgnqunmelvquqdwkmnq.supabase.co',
						'https://*.supabase.co',
						'https://www.google-analytics.com',
						'https://*.giphy.com'
					],
					'worker-src': ['self', 'blob:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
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
