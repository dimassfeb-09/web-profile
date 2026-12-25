import { describe, expect, it, vi } from 'vitest';
vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => ({
	UPSTASH_REDIS_REST_URL: undefined,
	UPSTASH_REDIS_REST_TOKEN: undefined
}));
import { isSessionActive, registerSession, revokeSession, SessionStoreUnavailable } from './session-store';

describe('Redis is required for production sessions', () => {
	it('does not accept, register or revoke sessions without configured Redis', async () => {
		await expect(isSessionActive('a')).rejects.toBeInstanceOf(SessionStoreUnavailable);
		await expect(registerSession('a', 60)).rejects.toBeInstanceOf(SessionStoreUnavailable);
		await expect(revokeSession('a')).rejects.toBeInstanceOf(SessionStoreUnavailable);
	});
});
