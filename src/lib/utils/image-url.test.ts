import { describe, expect, it } from 'vitest';
import { getResponsiveImage, RESPONSIVE_IMAGE_WIDTHS, versionedImageUrl } from './image-url';

const image = 'https://atgnqunmelvquqdwkmnq.supabase.co/storage/v1/object/public/projects/example.avif';

describe('responsive image URLs', () => {
	it('resizes existing AVIF files without guessing a different extension', () => {
		const result = getResponsiveImage(image, 'abc123')!;
		expect(result).not.toBeNull();
		const fallback = new URL(result.src, 'https://example.com');
		expect(fallback.pathname).toBe('/api/image-proxy');
		expect(fallback.searchParams.get('url')).toBe(image + '?v=abc123');
		expect(fallback.searchParams.get('w')).toBe('640');
		const candidates = result.srcset.split(', ');
		expect(candidates).toHaveLength(RESPONSIVE_IMAGE_WIDTHS.length);
		for (const [index, candidate] of candidates.entries()) {
			const [url, descriptor] = candidate.split(' ');
			expect(descriptor).toBe(RESPONSIVE_IMAGE_WIDTHS[index] + 'w');
			expect(new URL(url, 'https://example.com').searchParams.get('w')).toBe(String(RESPONSIVE_IMAGE_WIDTHS[index]));
		}
	});

	it('preserves query parameters and replaces the version', () => {
		expect(versionedImageUrl(image + '?foo=1&v=old', 'new')).toBe(image + '?foo=1&v=new');
		expect(getResponsiveImage(image + '?foo=1', 'new')).toBeNull();
		expect(new URL(getResponsiveImage(image + '?v=old', 'new')!.src, 'https://example.com').searchParams.get('url'))
			.toBe(image + '?v=new');
	});

	it.each([
		null, '', '/images/project-placeholder.jpeg', 'data:image/png;base64,AAAA',
		'https://example.com/pic.avif',
		'https://atgnqunmelvquqdwkmnq.supabase.co.evil.com/storage/v1/object/public/foo.avif',
		image.replace('https:', 'http:'), image.replace('/public/', '/sign/'),
		image.replace('.avif', '.gif'), image.replace('.avif', '.svg')
	])('does not optimize unsupported source %s', (src) => {
		expect(getResponsiveImage(src)).toBeNull();
	});
});
