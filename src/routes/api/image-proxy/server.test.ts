import { afterEach, describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { GET } from './+server';

const source = 'https://atgnqunmelvquqdwkmnq.supabase.co/storage/v1/object/public/projects/photo.avif';
function request(width: string, image = source) {
	const url = new URL('https://www.dimassfeb.com/api/image-proxy');
	url.searchParams.set('url', image);
	url.searchParams.set('w', width);
	return GET({ request: new Request(url), url } as Parameters<typeof GET>[0]);
}

afterEach(() => vi.unstubAllGlobals());

describe('image proxy thumbnails', () => {
	it('generates a cacheable smaller WebP response', async () => {
		const original = await sharp({
			create: { width: 1200, height: 800, channels: 3, background: '#fa0' }
		}).avif().toBuffer();
		vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array(original), {
			headers: { 'content-type': 'image/avif' }
		})));
		const response = await request('640');
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toBe('image/webp');
		expect(response.headers.get('cache-control')).toContain('s-maxage=604800');
		expect(response.headers.get('etag')).toBeTruthy();
		const meta = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
		expect(meta.width).toBe(640);
		expect(meta.format).toBe('webp');
	});
	it('rejects non-allowlisted widths and private paths without an upstream request', async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);
		expect((await request('999999')).status).toBe(400);
		expect((await request('640', source.replace('/public/', '/sign/'))).status).toBe(400);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
