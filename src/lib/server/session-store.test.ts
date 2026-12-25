import { beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ unavailable: false, values: new Map<string, string>(), set: vi.fn() }));
vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => ({
	UPSTASH_REDIS_REST_URL: 'https://redis.example.invalid',
	UPSTASH_REDIS_REST_TOKEN: 'mock-only'
}));
vi.mock('@upstash/redis', () => ({
	Redis: class {
		async set(key: string, value: string, options: unknown) {
			if (state.unavailable) throw new Error('unavailable');
			state.set(key, value, options);
			state.values.set(key, value);
			return 'OK';
		}
		async get(key: string) {
			if (state.unavailable) throw new Error('unavailable');
			return state.values.get(key) ?? null;
		}
		async del(key: string) {
			if (state.unavailable) throw new Error('unavailable');
			state.values.delete(key);
			return 1;
		}
	}
}));
import { isSessionActive, registerSession, revokeSession, SessionStoreUnavailable } from './session-store';

describe('Redis session state', () => {
	beforeEach(() => { state.unavailable = false; state.values.clear(); state.set.mockClear(); });
	it('stores an active session with TTL and revokes it idempotently', async () => {
		expect(await isSessionActive('a')).toBe(false);
		await registerSession('a', 86400);
		expect(state.set).toHaveBeenCalledWith('admin:session:v1:a', 'active', { ex: 86400 });
		expect(await isSessionActive('a')).toBe(true);
		await revokeSession('a');
		await revokeSession('a');
		expect(await isSessionActive('a')).toBe(false);
	});
	it('does not fall back to memory during a Redis outage', async () => {
		state.unavailable = true;
		await expect(registerSession('a', 86400)).rejects.toBeInstanceOf(SessionStoreUnavailable);
		await expect(isSessionActive('a')).rejects.toBeInstanceOf(SessionStoreUnavailable);
		await expect(revokeSession('a')).rejects.toBeInstanceOf(SessionStoreUnavailable);
	});
});
