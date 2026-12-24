import type { RequestHandler } from './$types';
import pool from '$lib/db';
import { renderSitemap, type SitemapRow } from '$lib/server/sitemap';

export const GET: RequestHandler = async () => {
	try {
		// One snapshot, no full Tiptap bodies, no cursor gaps or 50-row cap.
		// Projects have no reliable updated_at; omit lastmod rather than invent it.
		const { rows } = await pool.query<SitemapRow>(`
			SELECT 'blog' AS section, slug, COALESCE(updated_at, published_at) AS modified
			FROM blogs WHERE is_published = true
			UNION ALL
			SELECT 'projects', slug, NULL::timestamptz FROM projects WHERE slug IS NOT NULL
			UNION ALL
			SELECT 'achievements', slug, updated_at FROM achievements WHERE slug IS NOT NULL
		`);
		return new Response(renderSitemap(rows), {
			headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=3600' }
		});
	} catch (error) {
		console.error('Unable to generate complete sitemap:', error);
		return new Response('Sitemap temporarily unavailable', {
			status: 503, headers: { 'Retry-After': '300', 'Cache-Control': 'no-store' }
		});
	}
};
