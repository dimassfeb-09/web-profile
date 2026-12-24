import type { RequestHandler } from './$types';
import { SITE_URL } from '$lib/seo';

// Search and AI discovery use the same public content and security rules.
// Training crawler access remains unchanged (inherits the wildcard group).
const publicRules = `Allow: /
Disallow: /admin
Allow: /admin/login$
Disallow: /api/
Allow: /api/image-proxy?
Disallow: /mcp
`;

export const GET: RequestHandler = () => new Response(
	`User-agent: *
${publicRules}
User-agent: Googlebot
User-agent: Bingbot
User-agent: OAI-SearchBot
User-agent: PerplexityBot
User-agent: Claude-SearchBot
${publicRules}
User-agent: AhrefsBot
Crawl-delay: 10
${publicRules}
Sitemap: ${SITE_URL}/sitemap.xml
`,
	{ headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=3600' } }
);
