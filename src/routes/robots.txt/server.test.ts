import { expect, it } from 'vitest';
import { GET } from './+server';

it('allows public discovery without exposing API and admin crawling', async () => {
	const response = await GET({} as never);
	const robots = await response.text();
	for (const group of robots.split('\n\n').filter((g) => g.includes('User-agent:'))) {
		expect(group).toContain('Disallow: /admin');
		expect(group).toContain('Disallow: /api/');
		expect(group).toContain('Allow: /api/image-proxy?');
		expect(group).toContain('Disallow: /mcp');
	}
	expect(robots).toContain('OAI-SearchBot');
	expect(robots).toContain('PerplexityBot');
	expect(robots).toContain('Sitemap: https://www.dimassfeb.com/sitemap.xml');
});
