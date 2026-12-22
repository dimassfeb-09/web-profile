import { describe, expect, it } from 'vitest';
import {
	checkRateLimit,
	shouldFailClosed,
	clientIp,
	emailIdentifier,
	resetRateLimit
} from './rate-limit';

// No Upstash env in tests, so these exercise the in-memory fallback, which
// shares the bucket semantics of the Redis path.
let seq = 0;
const unique = () => `test-${++seq}-${Date.now()}`;

describe('checkRateLimit', () => {
	it('allows up to the bucket limit, then blocks with a retry delay', async () => {
		const id = unique();
		for (let i = 0; i < 5; i++) {
			const result = await checkRateLimit('loginIpEmail', id);
			expect(result.success).toBe(true);
			expect(result.remaining).toBe(4 - i);
		}
		const blocked = await checkRateLimit('loginIpEmail', id);
		expect(blocked.success).toBe(false);
		expect(blocked.remaining).toBe(0);
		expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
		expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(15 * 60);
	});

	it('keeps buckets isolated: render traffic cannot consume the login budget', async () => {
		const id = unique();
		for (let i = 0; i < 30; i++) await checkRateLimit('render', id);
		expect((await checkRateLimit('render', id)).success).toBe(false);
		expect((await checkRateLimit('loginIpEmail', id)).success).toBe(true);
		expect((await checkRateLimit('loginIp', id)).success).toBe(true);
	});

	it('keeps identifiers isolated within a bucket', async () => {
		const a = unique();
		const b = unique();
		for (let i = 0; i < 6; i++) await checkRateLimit('loginIpEmail', a);
		expect((await checkRateLimit('loginIpEmail', a)).success).toBe(false);
		expect((await checkRateLimit('loginIpEmail', b)).success).toBe(true);
	});

	it('resetRateLimit clears the budget (successful login path)', async () => {
		const id = unique();
		for (let i = 0; i < 6; i++) await checkRateLimit('loginIpEmail', id);
		expect((await checkRateLimit('loginIpEmail', id)).success).toBe(false);
		await resetRateLimit('loginIpEmail', id);
		expect((await checkRateLimit('loginIpEmail', id)).success).toBe(true);
	});
});

describe('emailIdentifier', () => {
	it('normalizes case/whitespace and never contains the raw email', () => {
		const id = emailIdentifier('  Admin@Example.COM ');
		expect(id).toBe(emailIdentifier('admin@example.com'));
		expect(id).not.toContain('admin');
		expect(id).toMatch(/^[0-9a-f]{64}$/);
	});
});

describe('clientIp', () => {
	it('prefers getClientAddress over forwarded headers', () => {
		const request = new Request('https://www.dimassfeb.com/', {
			headers: { 'x-forwarded-for': '1.2.3.4' }
		});
		expect(clientIp(request, () => '5.6.7.8')).toBe('5.6.7.8');
	});

	it('falls back to the first forwarded hop when the adapter throws', () => {
		const request = new Request('https://www.dimassfeb.com/', {
			headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }
		});
		expect(
			clientIp(request, () => {
				throw new Error('no adapter');
			})
		).toBe('1.2.3.4');
	});
});

describe('shouldFailClosed', () => {
	it('fails closed for login and MCP buckets in production only', () => {
		for (const name of ['loginIpEmail', 'loginIp', 'loginEmail', 'mcp'] as const) {
			expect(shouldFailClosed(name, true)).toBe(true);
			expect(shouldFailClosed(name, false)).toBe(false);
		}
		for (const name of ['render', 'publicApi', 'adminApi'] as const) {
			expect(shouldFailClosed(name, true)).toBe(false);
		}
	});
});
