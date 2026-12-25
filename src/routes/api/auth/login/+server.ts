import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { AdminRepository } from '$lib/server/repositories/admin.repository';
import { login } from '$lib/auth';
import {
	checkRateLimit,
	clientIp,
	emailIdentifier,
	rateLimitHeaders,
	resetRateLimit,
	type RateLimitResult
} from '$lib/server/rate-limit';

const LoginSchema = z.object({
	email: z.string().trim().toLowerCase().email().max(254),
	// bcrypt only consumes the first 72 bytes; cap input so a giant password
	// cannot be used as a CPU/memory lever.
	password: z.string().min(1).max(256)
});

// Fixed dummy bcrypt hash. Compared against when the email does not
// exist so unknown-email and wrong-password take the same bcrypt time.
const DUMMY_HASH = '$2b$10$7Wi.BoMbQPP95K.JUJNQ9.trAw7O7uEJlNkHaX6KmPvGxsjlSYQDm';

function tooMany(result: RateLimitResult) {
	return json(
		{ status: 429, message: 'Too many login attempts. Please try again later.' },
		{ status: 429, headers: rateLimitHeaders(result) }
	);
}

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
	try {
		const ip = clientIp(request, getClientAddress);

		// Coarse per-IP brake first, before any parsing or DB work.
		const ipLimit = await checkRateLimit('loginIp', ip);
		if (!ipLimit.success) return tooMany(ipLimit);

		let body: unknown;
		try {
			body = await request.json();
		} catch {
			return json({ status: 400, message: 'Invalid request body' }, { status: 400 });
		}

		const parsed = LoginSchema.safeParse(body);
		if (!parsed.success) {
			return json({ status: 400, message: 'Email and password are required' }, { status: 400 });
		}
		const { email, password } = parsed.data;
		const emailId = emailIdentifier(email);

		// Per IP+email (5/15m) and per email across all IPs (20/1h, stops
		// distributed brute force against the single admin account).
		const [pairLimit, emailLimit] = await Promise.all([
			checkRateLimit('loginIpEmail', `${ip}:${emailId}`),
			checkRateLimit('loginEmail', emailId)
		]);
		if (!pairLimit.success) return tooMany(pairLimit);
		if (!emailLimit.success) return tooMany(emailLimit);

		const admin = await AdminRepository.findByEmail(email);
		const isPasswordValid = await bcrypt.compare(password, admin?.password ?? DUMMY_HASH);

		if (!admin || admin.role !== 'admin' || !isPasswordValid) {
			return json({ status: 401, message: 'Invalid credentials' }, { status: 401 });
		}

		// Success clears the failure budgets (the coarse per-IP bucket stays,
		// it also counts legitimate traffic).
		await Promise.all([
			resetRateLimit('loginIpEmail', `${ip}:${emailId}`),
			resetRateLimit('loginEmail', emailId)
		]);

		await login(cookies, {
			id: String(admin.id),
			email: admin.email,
			role: admin.role
		});

		return json({ status: 200, message: 'Login successful' });
	} catch (error) {
		console.error('Login error:', error);
		return json({ status: 500, message: 'An internal error occurred' }, { status: 500 });
	}
};
