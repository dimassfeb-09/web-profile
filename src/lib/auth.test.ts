import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Cookies } from '@sveltejs/kit';
import { SignJWT } from 'jose';

const state = vi.hoisted(() => ({ active: new Set<string>(), unavailable: false }));
vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => ({ JWT_SECRET: 'local-test-key-only-not-for-production' }));
vi.mock('$lib/server/session-store', () => ({
	registerSession: vi.fn(async (id: string) => { if (state.unavailable) throw new Error('unavailable'); state.active.add(id); }),
	isSessionActive: vi.fn(async (id: string) => { if (state.unavailable) throw new Error('unavailable'); return state.active.has(id); }),
	revokeSession: vi.fn(async (id: string) => { if (state.unavailable) throw new Error('unavailable'); state.active.delete(id); })
}));
import { decrypt, encrypt, login, logout, getSession } from './auth';

const admin = { id: '1', email: 'test@example.invalid', role: 'admin' };

describe('revocable admin sessions', () => {
	beforeEach(() => { state.active.clear(); state.unavailable = false; });
	it('registers a signed token, sets secure cookie, and prevents replay after logout', async () => {
		let token = '';
		const set = vi.fn((_name: string, value: string) => { token = value; });
		const cookies = { set, get: vi.fn(() => token), delete: vi.fn() } as unknown as Cookies;
		await login(cookies, admin);
		expect(set).toHaveBeenCalledWith('admin-token', expect.any(String), expect.objectContaining({ httpOnly: true, secure: true, sameSite: 'strict', maxAge: 86400 }));
		expect(await decrypt(token)).toMatchObject(admin);
		await logout(cookies);
		expect(cookies.delete).toHaveBeenCalled();
		await expect(decrypt(token)).rejects.toThrow('revoked');
		expect(await getSession(cookies)).toBeNull();
	});
	it('fails closed when the session store is unavailable', async () => {
		const token = await encrypt(admin);
		state.unavailable = true;
		const cookies = { get: vi.fn(() => token), delete: vi.fn() } as unknown as Cookies;
		await expect(decrypt(token)).rejects.toThrow('unavailable');
		await expect(logout(cookies)).rejects.toThrow('unavailable');
		expect(cookies.delete).not.toHaveBeenCalled();
		await expect(encrypt(admin)).rejects.toThrow('unavailable');
	});
	it('rejects old tokens without a session identifier', async () => {
		const legacy = await new SignJWT(admin).setProtectedHeader({ alg: 'HS256' }).setIssuer('dimassfeb.com')
			.setAudience('dimassfeb-admin').setSubject(admin.id).setIssuedAt().setExpirationTime('1h')
			.sign(new TextEncoder().encode('local-test-key-only-not-for-production'));
		await expect(decrypt(legacy)).rejects.toThrow();
	});
	it('rejects registered sessions without admin role', async () => {
		const token = await encrypt({ ...admin, role: 'viewer' });
		await expect(decrypt(token)).rejects.toThrow('Invalid session payload');
	});
});
