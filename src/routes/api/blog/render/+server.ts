import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { renderBlogContent } from '$lib/tiptap';
import { requireAuth } from '$lib/auth';
import {
	checkRateLimit,
	clientIp,
	rateLimitHeaders
} from '$lib/server/rate-limit';

const MAX_CONTENT_BYTES = 256 * 1024;

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
	try {
		// Only the admin blog preview calls this; it was previously public,
		// which made it a free CPU endpoint sharing the login rate-limit bucket.
		let session;
		try {
			session = await requireAuth(cookies);
		} catch {
			return json({ error: 'Unauthorized' }, { status: 401 });
		}

		const ip = clientIp(request, getClientAddress);
		const limit = await checkRateLimit('render', `${ip}:${session.id}`);
		if (!limit.success) {
			return json(
				{ error: 'Rate limit exceeded' },
				{ status: 429, headers: rateLimitHeaders(limit) }
			);
		}

		const { content } = await request.json();
		if (!content || typeof content !== 'object') {
			return json({ error: 'Missing content' }, { status: 400 });
		}
		if (JSON.stringify(content).length > MAX_CONTENT_BYTES) {
			return json({ error: 'Content too large' }, { status: 413 });
		}

		const html = await renderBlogContent(content);
		return json({ html });
	} catch (error) {
		console.error('Error rendering blog content:', error);
		return json({ error: 'Failed to render content' }, { status: 500 });
	}
};
