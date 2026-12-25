import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminRepository } from '$lib/server/repositories/admin.repository';
import { login } from '$lib/auth';
import { checkRateLimit, resetRateLimit } from '$lib/server/rate-limit';
import { POST } from './+server';

vi.mock('$lib/server/repositories/admin.repository', () => ({
	AdminRepository: { findByEmail: vi.fn() }
}));

vi.mock('$lib/auth', () => ({ login: vi.fn() }));

vi.mock('$lib/server/rate-limit', async (importOriginal) => {
	const original = await importOriginal<typeof import('$lib/server/rate-limit')>();
	return {
		...original,
		checkRateLimit: vi.fn(),
		resetRateLimit: vi.fn().mockResolvedValue(undefined)
	};
});

const repo = AdminRepository as unknown as { findByEmail: ReturnType<typeof vi.fn> };
const loginMock = login as unknown as ReturnType<typeof vi.fn>;
const limitMock = checkRateLimit as unknown as ReturnType<typeof vi.fn>;
const resetMock = resetRateLimit as unknown as ReturnType<typeof vi.fn>;

const allowed = {
	success: true,
	limit: 5,
	remaining: 4,
	resetAt: Date.now() + 900_000,
	retryAfterSeconds: 0
};

const call = (body: unknown) =>
	POST({
		request: new Request('https://www.dimassfeb.com/api/auth/login', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body)
		}),
		cookies: { set: vi.fn(), get: vi.fn(), delete: vi.fn() },
		getClientAddress: () => '203.0.113.10'
	} as never) as Promise<Response>;

describe('POST /api/auth/login', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		limitMock.mockResolvedValue(allowed);
		repo.findByEmail.mockResolvedValue(null);
	});

	it('rejects malformed input before touching the database', async () => {
		for (const body of [{}, { email: 'not-an-email', password: 'x' }, { email: 'a@b.co' }]) {
			const res = await call(body);
			expect(res.status).toBe(400);
		}
		expect(repo.findByEmail).not.toHaveBeenCalled();
	});

	it('returns the same 401 for unknown email and wrong password', async () => {
		const unknown = await call({ email: 'ghost@example.com', password: 'whatever' });
		expect(unknown.status).toBe(401);

		repo.findByEmail.mockResolvedValue({
			id: 1,
			email: 'admin@example.com',
			password: await bcrypt.hash('correct-password', 4),
			role: 'admin'
		});
		const wrong = await call({ email: 'admin@example.com', password: 'wrong-password' });
		expect(wrong.status).toBe(401);
		expect(await wrong.json()).toEqual(await unknown.clone().json());
		expect(loginMock).not.toHaveBeenCalled();
	});

	it('normalizes the email before lookup', async () => {
		await call({ email: '  Admin@Example.COM ', password: 'x' });
		expect(repo.findByEmail).toHaveBeenCalledWith('admin@example.com');
	});

	it('blocks with 429 and the real Retry-After when a bucket is exhausted', async () => {
		limitMock.mockImplementation(async (name: string) =>
			name === 'loginIpEmail'
				? { ...allowed, success: false, remaining: 0, retryAfterSeconds: 321 }
				: allowed
		);
		const res = await call({ email: 'admin@example.com', password: 'x' });
		expect(res.status).toBe(429);
		expect(res.headers.get('retry-after')).toBe('321');
		expect(repo.findByEmail).not.toHaveBeenCalled();
	});

	it('checks IP, IP+email and email buckets', async () => {
		await call({ email: 'admin@example.com', password: 'x' });
		const buckets = limitMock.mock.calls.map(([name]) => name);
		expect(buckets).toEqual(expect.arrayContaining(['loginIp', 'loginIpEmail', 'loginEmail']));
	});

	it('rejects a valid password for a non-admin role', async () => {
		repo.findByEmail.mockResolvedValue({
			id: 8, email: 'viewer@example.invalid',
			password: await bcrypt.hash('correct-password', 4), role: 'viewer'
		});
		expect((await call({ email: 'viewer@example.invalid', password: 'correct-password' })).status).toBe(401);
		expect(loginMock).not.toHaveBeenCalled();
	});

	it('logs in and resets the failure budgets on success', async () => {
		repo.findByEmail.mockResolvedValue({
			id: 7,
			email: 'admin@example.com',
			password: await bcrypt.hash('correct-password', 4),
			role: 'admin'
		});
		const res = await call({ email: 'admin@example.com', password: 'correct-password' });
		expect(res.status).toBe(200);
		expect(loginMock).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ id: '7', email: 'admin@example.com', role: 'admin' })
		);
		const resetBuckets = resetMock.mock.calls.map(([name]) => name);
		expect(resetBuckets).toEqual(expect.arrayContaining(['loginIpEmail', 'loginEmail']));
	});
});
