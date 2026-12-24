import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { isThumbnailSource } from '$lib/utils/image-url';
import { isThumbnailWidth, resizeThumbnail } from './thumbnail';

const publicPath = 'https://atgnqunmelvquqdwkmnq.supabase.co/storage/v1/object/public/achievements/photo.avif';

describe('thumbnail resize', () => {
	it('accepts only bounded widths and safe public raster URLs', () => {
		expect(isThumbnailSource(new URL(publicPath + '?v=abc123'))).toBe(true);
		expect(isThumbnailSource(new URL(publicPath.replace('/public/', '/sign/')))).toBe(false);
		expect(isThumbnailSource(new URL(publicPath.replace('/achievements/', '/blogs/')))).toBe(false);
		expect(isThumbnailSource(new URL(publicPath + '?token=abc'))).toBe(false);
		expect(isThumbnailSource(new URL(publicPath.replace('.avif', '.svg')))).toBe(false);
		expect(isThumbnailWidth(640)).toBe(true);
		expect(isThumbnailWidth(99999)).toBe(false);
	});
	it('actually resizes AVIF into a WebP thumbnail', async () => {
		const original = await sharp({
			create: { width: 1200, height: 800, channels: 3, background: '#40a0e0' }
		}).avif().toBuffer();
		const result = await resizeThumbnail(original, 480);
		const meta = await sharp(result).metadata();
		expect(meta.format).toBe('webp');
		expect(meta.width).toBe(480);
		expect(meta.height).toBe(320);
		await expect(resizeThumbnail(original, 99999)).rejects.toThrow('Unsupported thumbnail width');
	});
	it('does not upscale smaller images', async () => {
		const input = await sharp({
			create: { width: 160, height: 100, channels: 3, background: '#eee' }
		}).png().toBuffer();
		const meta = await sharp(await resizeThumbnail(input, 640)).metadata();
		expect(meta.width).toBe(160);
	});
});
