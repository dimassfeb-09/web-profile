import sharp from 'sharp';
import { RESPONSIVE_IMAGE_WIDTHS } from '$lib/utils/image-url';

export function isThumbnailWidth(width: number): boolean {
	return RESPONSIVE_IMAGE_WIDTHS.some((w) => w === width);
}

export async function resizeThumbnail(input: Uint8Array, width: number): Promise<Buffer> {
	if (!isThumbnailWidth(width)) throw new Error('Unsupported thumbnail width');
	return sharp(input, { limitInputPixels: 25_000_000 })
		.rotate()
		.resize({ width, height: width * 2, fit: 'inside', withoutEnlargement: true })
		.webp({ quality: 75, effort: 3 })
		.toBuffer();
}
