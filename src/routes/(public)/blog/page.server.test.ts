import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BlogService } from '$lib/server/services/blog.service';
import { load } from './+page.server';

vi.mock('$lib/server/services/blog.service', () => ({
	BlogService: { getPublishedPage: vi.fn() }
}));

const fetchPage = vi.mocked(BlogService.getPublishedPage);
const getPage = (query = '') => load({ url: new URL('https://www.dimassfeb.com/blog' + query) } as never);

describe('crawlable blog pagination', () => {
	beforeEach(() => vi.clearAllMocks());

	it('shows 12 summaries with a next page if a 13th exists', async () => {
		fetchPage.mockResolvedValue(Array.from({ length: 13 }, (_, i) => ({ id: String(i), title: 'Title', slug: 'post-' + i })));
		expect(await getPage('?page=2')).toMatchObject({ page: 2, hasMore: true, blogs: Array.from({ length: 12 }, (_, i) => ({ id: String(i), title: 'Title', slug: 'post-' + i })) });
		expect(fetchPage).toHaveBeenCalledWith(2, 12);
	});

	it('redirects duplicate page one and rejects invalid or empty archive pages', async () => {
		await expect(getPage('?page=1')).rejects.toMatchObject({ status: 301, location: '/blog' });
		await expect(getPage('?page=0')).rejects.toMatchObject({ status: 404 });
		fetchPage.mockResolvedValue([]);
		await expect(getPage('?page=2')).rejects.toMatchObject({ status: 404 });
	});
});
