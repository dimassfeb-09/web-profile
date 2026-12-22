import { describe, expect, it, vi } from 'vitest';

// Production mode with NO Redis env configured.
vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => ({
	UPSTASH_REDIS_REST_URL: undefined,
	UPSTASH_REDIS_REST_TOKEN: undefined
}));

import { checkRateLimit } from './rate-limit';

describe('checkRateLimit without Redis env (production)', () => {
	it('fails CLOSED for login/MCP buckets', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		for (const name of ['loginIpEmail', 'loginIp', 'loginEmail', 'mcp'] as const) {
			const result = await checkRateLimit(name, `noenv-${name}`);
			expect(result.success).toBe(false);
			expect(result.retryAfterSeconds).toBe(60);
		}
	});

	it('keeps in-memory limiting for public buckets', async () => {
		const result = await checkRateLimit('publicApi', 'noenv-public');
		expect(result.success).toBe(true);
		expect(result.limit).toBe(120);
		expect(result.remaining).toBe(119);
	});
});
