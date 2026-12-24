export const SITE_URL = 'https://www.dimassfeb.com';
export const HOME_URL = SITE_URL + '/';
export const PERSON_ID = HOME_URL + '#person';
export const WEBSITE_ID = HOME_URL + '#website';
export const DEFAULT_OG_IMAGE = SITE_URL + '/og-image.png';

export function detailUrl(section: 'blog' | 'projects' | 'achievements', slug: string) {
	return SITE_URL + '/' + section + '/' + encodeURIComponent(slug);
}

export function absoluteImage(url?: string | null): string {
	if (!url) return DEFAULT_OG_IMAGE;
	try {
		const parsed = new URL(url, HOME_URL);
		if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) return parsed.href;
	} catch { /* fall back to public share image */ }
	return DEFAULT_OG_IMAGE;
}

export function blogPagePath(page: number) {
	return page === 1 ? '/blog' : '/blog?page=' + page;
}
