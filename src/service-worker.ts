/// <reference lib="webworker" />
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';

const worker = self as unknown as ServiceWorkerGlobalScope;

const ASSETS = [...immutable.map((a) => a.path), ...assets.map((a) => a.path)];

const CACHE_NAME = `offline-${version}`;

async function openCache() {
	return caches.open(CACHE_NAME);
}

async function cachePut(cache: Cache, request: Request, response: Response) {
	const cacheControl = response.headers.get('cache-control') ?? '';
	if (response.ok && !cacheControl.includes('no-store') && !cacheControl.includes('private')) {
		cache.put(request, response.clone());
	}
}

async function cacheFirst(request: Request): Promise<Response> {
	const cache = await openCache();
	const cached = await cache.match(request);
	if (cached) return cached;
	const response = await fetch(request);
	await cachePut(cache, request, response);
	return response;
}

async function cacheFirstOpaque(request: Request): Promise<Response> {
	const cache = await openCache();
	const cached = await cache.match(request);
	if (cached) return cached;
	const response = await fetch(request);
	if (response.ok || response.type === 'opaque') {
		cache.put(request, response.clone());
	}
	return response;
}

async function networkFirst(request: Request): Promise<Response> {
	const cache = await openCache();
	try {
		const response = await fetch(request);
		await cachePut(cache, request, response);
		return response;
	} catch {
		const cached = await cache.match(request);
		if (cached) return cached;
		const shell = await cache.match('/');
		if (shell) return shell;
		throw new Error('offline');
	}
}

worker.addEventListener('install', (event) => {
	event.waitUntil(
		// Do not download every route chunk, icon and font on the first visit.
		// Assets are cached as requested by the pages the visitor actually opens.
		worker.skipWaiting(),
	);
});

worker.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
			.then(() => worker.clients.claim()),
	);
});

worker.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);

	// Admin/auth/analytics/MCP: network only, never cached. (Admin *pages*
	// were already excluded; admin API GETs were not, so CMS data could
	// linger in the SW cache after logout.)
	if (
		url.pathname.startsWith('/admin') ||
		url.pathname.startsWith('/api/admin') ||
		url.pathname.startsWith('/api/auth') ||
		url.pathname === '/api/analytics' ||
		url.pathname === '/mcp'
	) {
		return;
	}

	// cross-origin images & stylesheets (Supabase) — cache first, offline fallback
	// note: fonts are self-hosted now (same-origin, precached in ASSETS via `files`)
	if (url.origin !== location.origin) {
		if (request.destination === 'image' || request.destination === 'style' || request.destination === 'font') {
			event.respondWith(cacheFirstOpaque(request));
		}
		return;
	}

	// same-origin image proxy & static assets — cache first (instant repeat)
	if (request.destination === 'image' || ASSETS.includes(url.pathname)) {
		event.respondWith(cacheFirst(request));
		return;
	}

	// Public API responses are only cached for the explicitly public,
	// CDN-cacheable section endpoint; other APIs go straight to network.
	if (url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/section/')) {
		return;
	}

	// Page navigations: network first, cached copy offline
	event.respondWith(networkFirst(request));
});