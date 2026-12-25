import { Buffer } from 'node:buffer';

interface CacheEntry<T> {
	value: T;
	expiresAt: number;
	tags: string[];
	estimatedBytes: number;
}

// Per-instance LRU, bounded by entries and estimated serialized payload size.
// This estimate bounds cached data volume, not exact JavaScript heap overhead.
export const MAX_CACHE_ENTRIES = 256;
export const MAX_CACHE_BYTES = 16 * 1024 * 1024;
const MAX_ENTRY_BYTES = 1024 * 1024;
const store = new Map<string, CacheEntry<unknown>>();
let cachedBytes = 0;

function remove(key: string) {
	const value = store.get(key);
	if (value) {
		cachedBytes -= value.estimatedBytes;
		store.delete(key);
	}
}

function removeExpired(now: number) {
	for (const [key, entry] of store) if (entry.expiresAt <= now) remove(key);
}

export async function cached<T>(
	key: string,
	fn: () => Promise<T>,
	opts: { ttl?: number; tags?: string[] } = {}
): Promise<T> {
	const { ttl = 3600, tags = [] } = opts;
	const entry = store.get(key);
	if (entry && entry.expiresAt > Date.now()) {
		store.delete(key);
		store.set(key, entry);
		return entry.value as T;
	}
	remove(key);
	const value = await fn();
	const now = Date.now();
	removeExpired(now);
	let estimatedBytes: number;
	try {
		const serialized = JSON.stringify(value);
		if (serialized === undefined) return value;
		estimatedBytes = Buffer.byteLength(serialized) + Buffer.byteLength(key) + 64;
	} catch {
		return value;
	}
	if (estimatedBytes > MAX_ENTRY_BYTES || ttl <= 0) return value;
	remove(key);
	while (store.size >= MAX_CACHE_ENTRIES || cachedBytes + estimatedBytes > MAX_CACHE_BYTES) {
		const oldest = store.keys().next().value;
		if (oldest === undefined) break;
		remove(oldest);
	}
	store.set(key, { value, expiresAt: now + ttl * 1000, tags, estimatedBytes });
	cachedBytes += estimatedBytes;
	return value;
}

export function revalidateTag(tag: string): void {
	for (const [key, entry] of store) if (entry.tags.includes(tag)) remove(key);
}
