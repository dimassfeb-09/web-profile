import { describe, expect, it } from 'vitest';
import { renderSitemap } from './sitemap';
import { absoluteImage, blogPagePath, detailUrl } from '$lib/seo';

describe('public SEO helpers', () => {
	it('produces canonical, encoded detail URLs and absolute share images', () => {
		expect(detailUrl('blog', 'a & b')).toBe('https://www.dimassfeb.com/blog/a%20%26%20b');
		expect(absoluteImage('/images/photo.png')).toBe('https://www.dimassfeb.com/images/photo.png');
		expect(absoluteImage('javascript:alert(1)')).toBe('https://www.dimassfeb.com/og-image.png');
		expect(blogPagePath(1)).toBe('/blog');
		expect(blogPagePath(2)).toBe('/blog?page=2');
	});

	it('uses real lastmod only, deduplicates and includes all rows', () => {
		const rows = Array.from({ length: 101 }, (_, i) => ({
			section: 'blog' as const, slug: 'post-' + i, modified: null
		}));
		const xml = renderSitemap([
			...rows,
			{ section: 'blog', slug: 'post-0', modified: '2026-12-01' },
			{ section: 'projects', slug: 'sample & work', modified: 'invalid' },
			{ section: 'achievements', slug: '', modified: null }
		]);
		expect(xml).toContain('https://www.dimassfeb.com/</loc>');
		expect(xml).toContain('/blog/post-100</loc>');
		expect(xml.match(/\/blog\/post-0<\/loc>/g)).toHaveLength(1);
		expect(xml).toContain('<lastmod>2026-12-01T00:00:00.000Z</lastmod>');
		expect(xml).toContain('/projects/sample%20%26%20work</loc></url>');
		expect(xml.match(/<lastmod>/g)).toHaveLength(1);
	});
});
