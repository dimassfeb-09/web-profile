import type { RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { COOKIE_NAME, decrypt } from '$lib/auth';
import {
	checkRateLimit,
	clientIp,
	rateLimitHeaders,
	type RateLimitName
} from '$lib/server/rate-limit';

const LOGIN_PATH = '/admin/login';

const isProtectedPage = (path: string) => path.startsWith('/admin') && path !== LOGIN_PATH;
const isProtectedApi = (path: string) => path.startsWith('/api/admin');
const isSensitivePath = (path: string) =>
	path.startsWith('/admin') ||
	path.startsWith('/api/admin') ||
	path.startsWith('/api/auth') ||
	path === '/api/analytics' ||
	path === '/mcp';

const SECURITY_HEADERS: Record<string, string> = {
	'X-DNS-Prefetch-Control': 'on',
	'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
	'X-Frame-Options': 'DENY',
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
	'Cross-Origin-Opener-Policy': 'same-origin',
	'Content-Security-Policy': [
		"default-src 'self'",
		// 'unsafe-inline' is required by SvelteKit hydration/JSON-LD inline
		// scripts; everything else is locked down around it.
		"script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
		...(import.meta.env.DEV ? ["worker-src 'self' blob:"] : []),
		"style-src 'self' 'unsafe-inline'",
		"font-src 'self'",
		"img-src 'self' data: blob: https://atgnqunmelvquqdwkmnq.supabase.co https://*.supabase.co https://*.supabase.in https://lh3.googleusercontent.com https://*.giphy.com",
		"connect-src 'self' https://atgnqunmelvquqdwkmnq.supabase.co https://*.supabase.co https://www.google-analytics.com https://*.giphy.com",
		"object-src 'none'",
		"base-uri 'self'",
		"form-action 'self'",
		"frame-ancestors 'none'"
	].join('; ')
};

function withSecurityHeaders(response: Response, path: string): Response {
	for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
		// A route may set a stricter CSP than the site default (image proxy
		// sandboxes its responses); never loosen it back.
		if (key === 'Content-Security-Policy' && response.headers.has(key)) continue;
		response.headers.set(key, value);
	}
	if (isSensitivePath(path)) {
		// Admin/auth/analytics/MCP responses must never land in a shared or
		// service-worker cache.
		response.headers.set('Cache-Control', 'no-store');
	}
	return response;
}

function redirectResponse(
	location: string,
	path: string,
	status = 303,
	extraHeaders: Record<string, string> = {}
): Response {
	return withSecurityHeaders(
		new Response(null, { status, headers: { Location: location, ...extraHeaders } }),
		path
	);
}

/** Manual Set-Cookie for early returns that bypass `resolve()` cookie merging. */
function clearCookieHeader(event: RequestEvent): Record<string, string> {
	const secure = event.url.protocol === 'https:' ? '; Secure' : '';
	return {
		'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`
	};
}

function unauthorizedApi(path: string, extraHeaders: Record<string, string> = {}): Response {
	return withSecurityHeaders(
		new Response(JSON.stringify({ status: 401, message: 'Unauthorized' }), {
			status: 401,
			headers: { 'content-type': 'application/json', ...extraHeaders }
		}),
		path
	);
}

/**
 * Which app-level bucket guards this request, if any. Page/SSR traffic is
 * limited at the Vercel Firewall edge instead of paying a Redis round-trip
 * per page view; login and blog-render enforce their own stricter buckets
 * in their endpoints.
 */
function bucketFor(event: RequestEvent): RateLimitName | null {
	const { pathname } = event.url;
	const method = event.request.method;

	if (pathname === '/mcp') return 'mcp';
	if (pathname === '/api/auth/login' || pathname === '/api/blog/render') return null;
	if (isProtectedApi(pathname) || pathname === '/api/analytics') return 'adminApi';
	if (pathname.startsWith('/api/blog') && method !== 'GET') return 'adminApi';
	if (pathname.startsWith('/api/')) return 'publicApi';
	return null;
}

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	const cookie = event.cookies.get(COOKIE_NAME);

	if (event.url.host === 'dimassfeb.com') {
		// 301 for safe methods (SEO canonical), 308 otherwise so POST bodies
		// and methods survive the apex -> www hop.
		const status = event.request.method === 'GET' || event.request.method === 'HEAD' ? 301 : 308;
		return redirectResponse(
			`https://www.dimassfeb.com${event.url.pathname}${event.url.search}`,
			path,
			status
		);
	}

	// --- App-level rate limiting (API/MCP surfaces) ---
	const bucket = bucketFor(event);
	if (bucket) {
		const result = await checkRateLimit(bucket, clientIp(event.request, event.getClientAddress));
		if (!result.success) {
			return withSecurityHeaders(
				new Response(JSON.stringify({ status: 429, message: 'Too many requests' }), {
					status: 429,
					headers: { 'content-type': 'application/json', ...rateLimitHeaders(result) }
				}),
				path
			);
		}
	}

	// --- Session validation ---
	let sessionValid = false;
	let cookieInvalid = false;
	if (cookie) {
		try {
			await decrypt(cookie);
			sessionValid = true;
		} catch {
			cookieInvalid = true;
			// Drop the dead cookie so the browser stops presenting it.
			event.cookies.delete(COOKIE_NAME, { path: '/' });
		}
	}
	const clearHeaders = cookieInvalid ? clearCookieHeader(event) : {};

	if (isProtectedPage(path) || isProtectedApi(path)) {
		if (!sessionValid) {
			return isProtectedApi(path)
				? unauthorizedApi(path, clearHeaders)
				: redirectResponse(LOGIN_PATH, path, 303, clearHeaders);
		}
	}

	// Already signed in: the login page has nothing to offer. (Previously the
	// redirect was thrown inside the same try/catch that validated the cookie,
	// so the catch swallowed the redirect and the form stayed on screen.)
	if (path === LOGIN_PATH && sessionValid) {
		return redirectResponse('/admin/dashboard', path);
	}

	const response = await resolve(event);
	return withSecurityHeaders(response, path);
};
