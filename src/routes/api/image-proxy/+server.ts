import type { RequestHandler } from './$types';
import { createHash } from 'node:crypto';
import { json } from '@sveltejs/kit';
import { isThumbnailSource } from '$lib/utils/image-url';
import { isThumbnailWidth, resizeThumbnail } from '$lib/server/thumbnail';

const CACHE_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari dalam detik
const ALLOWED_HOSTS = new Set(['atgnqunmelvquqdwkmnq.supabase.co', 'lh3.googleusercontent.com']);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_REDIRECTS = 3;

function parseAllowedUrl(raw: string): URL | null {
	try {
		const parsed = new URL(raw);
		if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) return null;
		return parsed;
	} catch {
		return null;
	}
}

async function fetchImage(start: URL, thumbnail = false): Promise<Response> {
	let current = start;
	for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
		const response = await fetch(current, {
			redirect: 'manual',
			signal: AbortSignal.timeout(10_000)
		});
		if (response.status >= 300 && response.status < 400) {
			const location = response.headers.get('location');
			const next = location ? parseAllowedUrl(new URL(location, current).toString()) : null;
			if (!next || (thumbnail && !isThumbnailSource(next))) throw new Error('Redirect to disallowed URL');
			current = next;
			continue;
		}
		return response;
	}
	throw new Error('Too many redirects');
}

async function readCapped(response: Response): Promise<Uint8Array | null> {
	const declared = Number(response.headers.get('content-length'));
	if (Number.isFinite(declared) && declared > MAX_IMAGE_BYTES) return null;
	if (!response.body) return new Uint8Array(await response.arrayBuffer());

	const reader = response.body.getReader();
	const chunks: Uint8Array[] = [];
	let total = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		total += value.byteLength;
		if (total > MAX_IMAGE_BYTES) {
			await reader.cancel();
			return null;
		}
		chunks.push(value);
	}
	const buffer = new Uint8Array(total);
	let offset = 0;
	for (const chunk of chunks) {
		buffer.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return buffer;
}

export const GET: RequestHandler = async ({ request, url }) => {
	const imageUrl = url.searchParams.get('url');
	if (!imageUrl) {
		return json({ error: 'URL required' }, { status: 400 });
	}

	const parsed = parseAllowedUrl(imageUrl);
	if (!parsed) {
		return json({ error: 'Domain not allowed' }, { status: 403 });
	}

	const rawWidth = url.searchParams.get('w');
	const width = rawWidth === null ? null : Number(rawWidth);
	if (width !== null && (String(width) !== rawWidth || !isThumbnailWidth(width) || !isThumbnailSource(parsed) ||
		url.searchParams.getAll('url').length !== 1 || url.searchParams.getAll('w').length !== 1 ||
		[...url.searchParams.keys()].some((key) => key !== 'url' && key !== 'w'))) {
		return json({ error: 'Unsupported thumbnail source or width' }, { status: 400 });
	}

	try {
		const imageResponse = await fetchImage(parsed, width !== null);
		if (!imageResponse.ok) {
			return json({ error: 'Image not found' }, { status: 404 });
		}

		let contentType = (imageResponse.headers.get('content-type') ?? '')
			.split(';')[0]
			.trim()
			.toLowerCase();
		if (!contentType.startsWith('image/')) {
			return json({ error: 'Upstream is not an image' }, { status: 502 });
		}

		let imageBuffer = await readCapped(imageResponse);
		if (!imageBuffer) {
			return json({ error: 'Image too large' }, { status: 413 });
		}

		if (width !== null) {
			if (!['image/avif', 'image/webp', 'image/png', 'image/jpeg'].includes(contentType)) {
				return json({ error: 'Unsupported thumbnail format' }, { status: 415 });
			}
			imageBuffer = await resizeThumbnail(imageBuffer, width);
			contentType = 'image/webp';
		}

		const etag = `"${createHash('sha256').update(imageBuffer).digest('hex').slice(0, 16)}"`;
		const cacheControl = `public, max-age=${CACHE_MAX_AGE}, s-maxage=${CACHE_MAX_AGE}, stale-while-revalidate=86400`;
		// Sandbox the response so even an SVG with script cannot run in this
		// origin when opened directly.
		const baseHeaders = {
			ETag: etag,
			'Cache-Control': cacheControl,
			'Content-Security-Policy': "default-src 'none'; sandbox",
			'X-Content-Type-Options': 'nosniff'
		};

		if (request.headers.get('if-none-match') === etag) {
			return new Response(null, { status: 304, headers: baseHeaders });
		}

		return new Response(Buffer.from(imageBuffer), {
			status: 200,
			headers: {
				...baseHeaders,
				'Cache-Control': `${cacheControl}, immutable`,
				'Content-Type': contentType,
				'Content-Length': String(imageBuffer.byteLength)
			}
		});
	} catch (error) {
		console.error('Image proxy error:', error);
		return json({ error: 'Internal Server Error' }, { status: 500 });
	}
};
