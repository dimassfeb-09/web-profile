import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decrypt } from '$lib/auth';
import { checkRateLimit } from '$lib/server/rate-limit';
import { handle } from './hooks.server';

vi.mock('$lib/auth', () => ({
	COOKIE_NAME: 'admin-token',
	decrypt: vi.fn()
}));

vi.mock('$lib/server/rate-limit', () => ({
	checkRateLimit: vi.fn(),
	clientIp: () => '203.0.113.10',
	rateLimitHeaders: (result: { retryAfterSeconds: number; limit: number; remaining: number; resetAt: number }) => ({
		'Retry-After': String(result.retryAfterSeconds),
		'X-RateLimit-Limit': String(result.limit),
		'X-RateLimit-Remaining': String(result.remaining),
		'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000))
	})
}));

const decryptMock = decrypt as unknown as ReturnType<typeof vi.fn>;
const limitMock = checkRateLimit as unknown as ReturnType<typeof vi.fn>;

const allowed = {
	success: true,
	limit: 120,
	remaining: 119,
	resetAt: Date.now() + 30_000,
	retryAfterSeconds: 0
};

function makeEvent(path: string, options: { cookie?: string; method?: string; host?: string } = {}) {
	const url = new URL(`https://${options.host ?? 'www.dimassfeb.com'}${path}`);
	const cookies = {
		get: vi.fn(() => options.cookie),
		delete: vi.fn(),
		set: vi.fn()
	};
	const event = {
		url,
		request: new Request(url, { method: options.method ?? 'GET' }),
		cookies,
		getClientAddress: () => '203.0.113.10'
	};
	const resolve = vi.fn(async () => new Response('ok', { status: 200 }));
	return { event, resolve, cookies };
}

const run = (path: string, options?: Parameters<typeof makeEvent>[1]) => {
	const { event, resolve, cookies } = makeEvent(path, options);
	return {
		cookies,
		resolve,
		response: handle({ event, resolve } as never) as Promise<Response>
	};
};

describe('handle: session validation', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		limitMock.mockResolvedValue(allowed);
		decryptMock.mockResolvedValue({ id: '1', email: 'admin@example.com', role: 'admin' });
	});

	it('redirects an already signed-in user away from /admin/login', async () => {
		const { response, resolve } = run('/admin/login', { cookie: 'valid-token' });
		const res = await response;
		expect(res.status).toBe(303);
		expect(res.headers.get('location')).toBe('/admin/dashboard');
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect(resolve).not.toHaveBeenCalled();
	});

	it('lets an anonymous user see the login page', async () => {
		const { response, resolve } = run('/admin/login');
		const res = await response;
		expect(res.status).toBe(200);
		expect(res.headers.get('x-robots-tag')).toBe('noindex');
		expect(resolve).toHaveBeenCalled();
	});

	it('clears an invalid cookie and stays on the login page', async () => {
		decryptMock.mockRejectedValue(new Error('bad token'));
		const { response, cookies } = run('/admin/login', { cookie: 'expired-token' });
		const res = await response;
		expect(res.status).toBe(200);
		expect(cookies.delete).toHaveBeenCalledWith('admin-token', { path: '/' });
	});

	it('redirects anonymous admin page requests to login', async () => {
		const { response } = run('/admin/dashboard');
		const res = await response;
		expect(res.status).toBe(303);
		expect(res.headers.get('location')).toBe('/admin/login');
	});

	it('returns 401 JSON for anonymous admin API requests', async () => {
		const { response } = run('/api/admin/projects');
		const res = await response;
		expect(res.status).toBe(401);
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect(await res.json()).toMatchObject({ status: 401 });
	});

	it('allows a valid session into admin pages with no-store', async () => {
		const { response } = run('/admin/dashboard', { cookie: 'valid-token' });
		const res = await response;
		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('no-store');
		expect(res.headers.get('x-frame-options')).toBe('DENY');
	});
});

describe('handle: rate limiting and canonical host', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		limitMock.mockResolvedValue(allowed);
		decryptMock.mockResolvedValue({ id: '1', email: 'admin@example.com', role: 'admin' });
	});

	it('returns 429 with Retry-After when the public API bucket is exhausted', async () => {
		limitMock.mockResolvedValue({ ...allowed, success: false, remaining: 0, retryAfterSeconds: 17 });
		const { response, resolve } = run('/api/projects');
		const res = await response;
		expect(res.status).toBe(429);
		expect(res.headers.get('retry-after')).toBe('17');
		expect(limitMock).toHaveBeenCalledWith('publicApi', '203.0.113.10');
		expect(resolve).not.toHaveBeenCalled();
	});

	it('uses the admin bucket for admin APIs and the MCP bucket for /mcp', async () => {
		await run('/api/admin/projects', { cookie: 'valid-token' }).response;
		expect(limitMock).toHaveBeenCalledWith('adminApi', '203.0.113.10');
		await run('/mcp', { method: 'POST' }).response;
		expect(limitMock).toHaveBeenCalledWith('mcp', '203.0.113.10');
	});

	it('does not app-limit page traffic (edge firewall covers it)', async () => {
		await run('/blog').response;
		expect(limitMock).not.toHaveBeenCalled();
	});

	it('301s apex GETs and 308s apex POSTs to www', async () => {
		const get = await run('/blog', { host: 'dimassfeb.com' }).response;
		expect(get.status).toBe(301);
		expect(get.headers.get('location')).toBe('https://www.dimassfeb.com/blog');
		const post = await run('/api/auth/login', { host: 'dimassfeb.com', method: 'POST' }).response;
		expect(post.status).toBe(308);
	});
});

describe('sensitive blog responses and session outages', () => {
	beforeEach(() => { vi.clearAllMocks(); limitMock.mockResolvedValue(allowed); });
	it('sets no-store on blog API and preserves cache policy of public section endpoint', async () => {
		for (const path of ['/api/blog', '/api/blog/example', '/api/blog/render']) {
			expect((await run(path).response).headers.get('cache-control')).toBe('no-store');
		}
		expect((await run('/api/section/blog').response).headers.get('cache-control')).toBeNull();
	});
	it('does not clear an active cookie when the session store is unavailable', async () => {
		const error = new Error('service unavailable');
		error.name = 'SessionStoreUnavailable';
		decryptMock.mockRejectedValue(error);
		const { response, cookies, resolve } = run('/admin/dashboard', { cookie: 'valid-token' });
		expect((await response).status).toBe(503);
		expect(cookies.delete).not.toHaveBeenCalled();
		expect(resolve).not.toHaveBeenCalled();
	});
	it('allows logout handler to revoke a session without a preliminary store lookup', async () => {
		const { response } = run('/api/auth/logout', { cookie: 'valid-token', method: 'POST' });
		await response;
		expect(decryptMock).not.toHaveBeenCalled();
	});
});
