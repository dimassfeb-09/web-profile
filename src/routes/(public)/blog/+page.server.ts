import { BlogService } from '$lib/server/services/blog.service';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 12;

export const load: PageServerLoad = async ({ url }) => {
	const raw = url.searchParams.get('page');
	if (raw !== null && (!/^[1-9]\d*$/.test(raw) || Number(raw) > 5000)) error(404, 'Page not found');
	const page = Number(raw ?? 1);
	if (raw === '1') redirect(301, '/blog');

	const rows = await BlogService.getPublishedPage(page, PAGE_SIZE);
	if (page > 1 && !rows.length) error(404, 'Page not found');

	return { blogs: rows.slice(0, PAGE_SIZE), page, hasMore: rows.length > PAGE_SIZE };
};
