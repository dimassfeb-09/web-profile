import { beforeEach, describe, expect, it, vi } from 'vitest';

// Production mode with Redis configured, but the Upstash client is mocked so
// timeout/unavailable behaviour can be exercised deterministically.
const state = vi.hoisted(() => ({
	mode: 'ok' as 'ok' | 'timeout' | 'throw'
}));

vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => ({
	UPSTASH_REDIS_REST_URL: 'https://redis.example.invalid',
	UPSTASH_REDIS_REST_TOKEN: 'test-token'
}));
vi.mock('@upstash/redis', () => ({
	Redis: class {
		constructor(_opts: unknown) {}
	}
}));
vi.mock('@upstash/ratelimit', () => ({
	Ratelimit: class {
		static slidingWindow(limit: number, window: string) {
			return { limit, window };
		}
		constructor(_opts: unknown) {}
		async limit(_identifier: string) {
			if (state.mode === 'throw') throw new Error('redis unavailable');
			if (state.mode === 'timeout') {
				// Mirrors @upstash/ratelimit: timeout resolves fail-open.
				return {
					success: true,
					limit: 0,
					remaining: 0,
					reset: 0,
					pending: Promise.resolve(),
					reason: 'timeout' as const
				};
			}
			return {
				success: true,
				limit: 5,
				remaining: 4,
				reset: Date.now() + 60_000,
				pending: Promise.resolve(),
				reason: undefined
			};
		}
		async resetUsedTokens(_identifier: string) {}
	}
}));

import { checkRateLimit } from './rate-limit';

describe('checkRateLimit with Redis configured (production)', () => {
	beforeEach(() => {
		state.mode = 'ok';
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	it('passes through a healthy Redis verdict', async () => {
		const result = await checkRateLimit('loginIpEmail', 'a@example.com');
		expect(result.success).toBe(true);
		expect(result.remaining).toBe(4);
	});

	it('fails CLOSED for login/MCP when Redis times out (library fail-open)', async () => {
		state.mode = 'timeout';
		for (const name of ['loginIpEmail', 'loginIp', 'loginEmail', 'mcp'] as const) {
			const result = await checkRateLimit(name, `timeout-${name}`);
			expect(result.success).toBe(false);
			expect(result.retryAfterSeconds).toBe(60);
		}
	});

	it('falls back to in-memory for public buckets on Redis timeout', async () => {
		state.mode = 'timeout';
		const result = await checkRateLimit('publicApi', 'timeout-public');
		expect(result.success).toBe(true);
		expect(result.limit).toBe(120);
	});

	it('fails CLOSED for login/MCP when Redis throws (unavailable)', async () => {
		state.mode = 'throw';
		for (const name of ['loginIpEmail', 'mcp'] as const) {
			const result = await checkRateLimit(name, `throw-${name}`);
			expect(result.success).toBe(false);
		}
	});

	it('falls back to in-memory for public buckets when Redis throws', async () => {
		state.mode = 'throw';
		const result = await checkRateLimit('publicApi', 'throw-public');
		expect(result.success).toBe(true);
		expect(result.limit).toBe(120);
	});
});
