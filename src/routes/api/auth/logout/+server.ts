import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { logout } from '$lib/auth';

export const POST: RequestHandler = async ({ cookies }) => {
	await logout(cookies);
	return json({ status: 200, message: 'Logged out successfully' });
};