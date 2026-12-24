import { SITE_URL, HOME_URL, detailUrl } from '$lib/seo';

export type SitemapRow = { section: 'blog' | 'projects' | 'achievements'; slug: string; modified: Date | string | null };

const escapeXml = (text: string) => text.replace(/[&<>"']/g, (c) =>
	({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!
);

export function renderSitemap(rows: SitemapRow[]) {
	const urls = new Map<string, string>();
	for (const path of ['/', '/blog', '/projects', '/achievements', '/certificates']) {
		urls.set(path === '/' ? HOME_URL : SITE_URL + path, '');
	}
	for (const { section, slug, modified } of rows) {
		if (!slug || !slug.trim() || slug === '.' || slug === '..') continue;
		const url = detailUrl(section, slug);
		const date = modified ? new Date(modified) : null;
		const lastmod = date && Number.isFinite(date.getTime()) ? date.toISOString() : '';
		if (!urls.has(url) || lastmod > urls.get(url)!) urls.set(url, lastmod);
	}
	return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		[...urls].map(([url, date]) => `  <url><loc>${escapeXml(url)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`).join('\n') +
		'\n</urlset>\n';
}
