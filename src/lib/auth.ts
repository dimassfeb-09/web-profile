import { dev } from '$app/env';
import { JWT_SECRET } from '$app/env/private';
import { SignJWT, jwtVerify } from 'jose';
import { randomUUID } from 'node:crypto';
import { registerSession, isSessionActive, revokeSession } from '$lib/server/session-store';
import type { Cookies } from '@sveltejs/kit';

export const COOKIE_NAME = 'admin-token';

const ISSUER = 'dimassfeb.com';
const AUDIENCE = 'dimassfeb-admin';
const SESSION_SECONDS = 24 * 60 * 60;

export interface AuthPayload {
	id: string;
	email: string;
	role?: string;
	[key: string]: unknown;
}

// JWT_SECRET is required in ALL environments (including development).
// Read lazily so the module loads during builds where the env var isn't set.
function getSecret(): Uint8Array {
	const jwtSecretValue = JWT_SECRET;
	if (!jwtSecretValue || jwtSecretValue.length < 16) {
		throw new Error(
			'FATAL: JWT_SECRET environment variable is not set or too short (minimum 16 characters, 32+ recommended).'
		);
	}
	if (jwtSecretValue.length < 32) {
		console.error('[auth] JWT_SECRET is shorter than 32 characters; rotate to a longer secret.');
	}
	return new TextEncoder().encode(jwtSecretValue);
}

export async function encrypt(payload: AuthPayload) {
	const sessionId = randomUUID();
	const token = await new SignJWT(payload)
		.setProtectedHeader({ alg: 'HS256' })
		.setIssuer(ISSUER)
		.setAudience(AUDIENCE)
		.setSubject(payload.id)
		.setIssuedAt()
		.setJti(sessionId)
		.setExpirationTime(`${SESSION_SECONDS}s`)
		.sign(getSecret());
	await registerSession(sessionId, SESSION_SECONDS);
	return token;
}

async function verifyToken(input: string): Promise<AuthPayload & { jti: string }> {
	const { payload } = await jwtVerify(input, getSecret(), {
		algorithms: ['HS256'],
		issuer: ISSUER,
		audience: AUDIENCE,
		requiredClaims: ['exp', 'iat', 'sub', 'jti']
	});
	const auth = payload as unknown as AuthPayload & { jti: string };
	if (!auth.id || !auth.email || auth.role !== 'admin' || !auth.jti || payload.sub !== auth.id) {
		throw new Error('Invalid session payload');
	}
	return auth;
}

export async function decrypt(input: string): Promise<AuthPayload> {
	const auth = await verifyToken(input);
	if (!await isSessionActive(auth.jti)) throw new Error('Session expired or revoked');
	return auth;
}

const baseCookieOptions = {
	httpOnly: true,
	// `dev` is compile-time truth, unlike a host-injected NODE_ENV.
	secure: !dev,
	sameSite: 'strict' as const,
	path: '/'
};

export async function login(cookies: Cookies, payload: AuthPayload) {
	const session = await encrypt(payload);
	cookies.set(COOKIE_NAME, session, { ...baseCookieOptions, maxAge: SESSION_SECONDS });
}

export async function logout(cookies: Cookies) {
	const token = cookies.get(COOKIE_NAME);
	if (token) {
		// Configuration errors must not silently report a successful revocation.
		getSecret();
		// Verify the signature but skip the active-session lookup: revocation is idempotent.
		const auth = await verifyToken(token).catch(() => null);
		if (auth) await revokeSession(auth.jti);
	}
	cookies.delete(COOKIE_NAME, baseCookieOptions);
}

export async function getSession(cookies: Cookies): Promise<AuthPayload | null> {
	const session = cookies.get(COOKIE_NAME);
	if (!session) return null;
	try {
		return await decrypt(session);
	} catch {
		return null;
	}
}

/**
 * Checks if the user is authenticated, throws an error if not.
 */
export async function requireAuth(cookies: Cookies): Promise<AuthPayload> {
	const session = await getSession(cookies);
	if (!session) {
		throw new Error('UNAUTHORIZED');
	}
	return session;
}
