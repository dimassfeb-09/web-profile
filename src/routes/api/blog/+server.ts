import type { RequestHandler } from './$types';
import { BlogService } from '$lib/server/services/blog.service';
import { requireAuth, getSession } from '$lib/auth';
import { json } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ url, cookies }) => {
	try {
		const session = await getSession(cookies);
		const onlyPublished = session ? url.searchParams.get('published') === 'true' : true;
		const rawCursor = url.searchParams.get('cursor');
		let cursor: string | null = null;
		if (rawCursor !== null) {
			if (rawCursor.length > 40 || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.test(rawCursor) || !Number.isFinite(Date.parse(rawCursor))) {
				return json({ status: 400, message: 'Invalid cursor' }, { status: 400 });
			}
			cursor = new Date(rawCursor).toISOString();
		}
		const limit = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get('limit'))) || 9));

		const result = await BlogService.getAllBlogs({ onlyPublished, cursor, limit, bypassCache: !onlyPublished });
		return json({ status: 200, message: 'Success', data: result });
	} catch (error) {
		console.error('Error in GET /api/blog:', error);
		return json({ status: 500, message: 'Internal Server Error', data: null }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	try {
		await requireAuth(cookies);

		const body = await request.json();

		if (!body.id || !body.title || !body.slug || !body.content) {
			return json({ status: 400, message: 'Missing required fields' }, { status: 400 });
		}

		const blog = await BlogService.createBlog(body);
		return json({ status: 201, message: 'Blog created successfully', data: blog }, { status: 201 });
	} catch (error) {
		console.error('Create Blog Error:', error);
		return json(
			{ status: 500, message: 'Internal Server Error', data: null },
			{ status: 500 }
		);
	}
};