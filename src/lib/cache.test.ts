import { describe, expect, it, vi } from 'vitest';
import { cached, revalidateTag, MAX_CACHE_ENTRIES, MAX_CACHE_BYTES } from '$lib/cache';

describe('cached', () => {
	it('caches the result and reuses it within TTL', async () => {
		const fn = vi.fn().mockResolvedValue('value');
		const first = await cached('a', fn, { ttl: 60 });
		const second = await cached('a', fn, { ttl: 60 });
		expect(first).toBe('value');
		expect(second).toBe('value');
		expect(fn).toHaveBeenCalledTimes(1);
	});

	it('revalidates by tag', async () => {
		const fn = vi.fn().mockResolvedValue('v1');
		await cached('b', fn, { tags: ['posts'] });
		revalidateTag('posts');
		const refetched = await cached('b', fn, { tags: ['posts'] });
		expect(fn).toHaveBeenCalledTimes(2);
		expect(refetched).toBe('v1');
	});

	it('does not invalidate entries with other tags', async () => {
		const fn = vi.fn().mockResolvedValue('x');
		await cached('c', fn, { tags: ['other'] });
		revalidateTag('posts');
		await cached('c', fn, { tags: ['other'] });
		expect(fn).toHaveBeenCalledTimes(1);
	});
});
describe('bounded cache', () => {
	it('evicts least recently used entries under the entry limit', async () => {
		const initial = vi.fn().mockResolvedValue('old');
		await cached('lru-initial', initial);
		for (let i = 0; i < MAX_CACHE_ENTRIES; i++) await cached(`lru-${i}`, async () => i);
		await cached('lru-initial', initial);
		expect(initial).toHaveBeenCalledTimes(2);
	});
	it('skips oversized individual values', async () => {
		const compute = vi.fn().mockResolvedValue('x'.repeat(1024 * 1024 + 1));
		await cached('oversized', compute);
		await cached('oversized', compute);
		expect(compute).toHaveBeenCalledTimes(2);
	});
	it('evicts entries before exceeding the serialized payload budget', async () => {
		const first = vi.fn().mockResolvedValue('x'.repeat(512 * 1024));
		await cached('byte-initial', first);
		const count = Math.ceil(MAX_CACHE_BYTES / (512 * 1024));
		for (let i = 0; i < count; i++) await cached(`byte-${i}`, async () => 'y'.repeat(512 * 1024));
		await cached('byte-initial', first);
		expect(first).toHaveBeenCalledTimes(2);
	});
});
