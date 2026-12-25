import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { logout } from '$lib/auth';

export const POST: RequestHandler = async ({ cookies }) => {
	try {
		await logout(cookies);
		return json({ status: 200, message: 'Logged out successfully' });
	} catch {
		return json({ status: 503, message: 'Logout unavailable. Please try again.' }, { status: 503 });
	}
};