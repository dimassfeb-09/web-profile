import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BlogService } from '$lib/server/services/blog.service';
import { getSession } from '$lib/auth';
import { GET } from './+server';

vi.mock('$lib/auth', () => ({ requireAuth: vi.fn(), getSession: vi.fn() }));
vi.mock('$lib/server/services/blog.service', () => ({ BlogService: { getAllBlogs: vi.fn() } }));

const get = (query: string) => GET({
	url: new URL('https://www.dimassfeb.com/api/blog' + query),
	cookies: {}
} as never) as Promise<Response>;

describe('public and private blog API', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(getSession).mockResolvedValue(null);
		vi.mocked(BlogService.getAllBlogs).mockResolvedValue({ blogs: [], nextCursor: null, hasMore: false });
	});
	it('forces anonymous requests to published articles even with published=false', async () => {
		expect((await get('?published=false')).status).toBe(200);
		expect(BlogService.getAllBlogs).toHaveBeenCalledWith(expect.objectContaining({ onlyPublished: true, bypassCache: false }));
	});
	it('bypasses memo cache for admin draft listing', async () => {
		vi.mocked(getSession).mockResolvedValue({ id: '1', email: 'admin@example.invalid', role: 'admin' });
		expect((await get('?published=false')).status).toBe(200);
		expect(BlogService.getAllBlogs).toHaveBeenCalledWith(expect.objectContaining({ onlyPublished: false, bypassCache: true }));
	});
	it('rejects malformed cursors without querying the repository', async () => {
		expect((await get('?cursor=invalid')).status).toBe(400);
		expect(BlogService.getAllBlogs).not.toHaveBeenCalled();
	});
	it('normalizes equivalent timestamp cursors to a canonical cache key', async () => {
		expect((await get('?cursor=2026-12-25')).status).toBe(200);
		expect(BlogService.getAllBlogs).toHaveBeenCalledWith(expect.objectContaining({ cursor: '2026-12-25T00:00:00.000Z' }));
	});
});
