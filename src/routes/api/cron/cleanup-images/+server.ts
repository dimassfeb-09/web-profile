import type { RequestHandler } from './$types';
import { createHash, timingSafeEqual } from 'node:crypto';
import { dev } from '$app/env';
import { json } from '@sveltejs/kit';
import { CRON_SECRET } from '$app/env/private';
import { ImageService } from '$lib/server/services/image.service';

function secretMatches(presented: string | null, expected: string): boolean {
	// Hash both sides so timingSafeEqual always compares equal-length buffers.
	const a = createHash('sha256').update(presented ?? '').digest();
	const b = createHash('sha256').update(`Bearer ${expected}`).digest();
	return timingSafeEqual(a, b);
}

async function handleCleanup(request: Request) {
	try {
		const cronSecret = CRON_SECRET;

		if (!cronSecret) {
			if (!dev) {
				console.error('CRON_SECRET not configured');
				return json({ message: 'Server misconfigured' }, { status: 500 });
			}
		} else if (!secretMatches(request.headers.get('authorization'), cronSecret)) {
			return json({ message: 'Unauthorized' }, { status: 401 });
		}

		const result = await ImageService.cleanupOrphanImages();

		return json({
			status: 200,
			message: 'Cleanup completed successfully',
			data: result
		});
	} catch (error) {
		console.error('Cleanup Cron Error:', error);
		return json({ status: 500, message: 'Internal Server Error' }, { status: 500 });
	}
}

export const POST: RequestHandler = async ({ request }) => {
	return handleCleanup(request);
};

export const GET: RequestHandler = async ({ request }) => {
	// Vercel Cron invokes with GET + Authorization: Bearer $CRON_SECRET.
	// (The previous production 405 meant the scheduled cleanup never ran.)
	return handleCleanup(request);
};
