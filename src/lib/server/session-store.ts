import { dev } from '$app/env';
import { UPSTASH_REDIS_REST_TOKEN, UPSTASH_REDIS_REST_URL } from '$app/env/private';
import { Redis } from '@upstash/redis';

export class SessionStoreUnavailable extends Error {
	constructor() {
		super('Admin session store unavailable');
		this.name = 'SessionStoreUnavailable';
	}
}

const redis = UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN
	? new Redis({ url: UPSTASH_REDIS_REST_URL, token: UPSTASH_REDIS_REST_TOKEN })
	: undefined;
const memory = new Map<string, number>();
const key = (id: string) => `admin:session:v1:${id}`;

async function useStore<T>(remote: (client: Redis) => Promise<T>, local: () => T): Promise<T> {
	if (redis) {
		try {
			return await remote(redis);
		} catch {
			throw new SessionStoreUnavailable();
		}
	}
	if (!dev) throw new SessionStoreUnavailable();
	return local();
}

// Active sessions only. Missing or expired entries are never authenticated.
// The TTL prevents orphaned session records accumulating after cookie expiry.
export async function registerSession(id: string, ttlSeconds: number): Promise<void> {
	await useStore(async (client) => {
		if (await client.set(key(id), 'active', { ex: ttlSeconds }) !== 'OK') throw new Error('Session not stored');
	}, () => {
		for (const [k, expires] of memory) if (expires <= Date.now()) memory.delete(k);
		while (memory.size >= 1000) memory.delete(memory.keys().next().value!);
		memory.set(id, Date.now() + ttlSeconds * 1000);
	});
}

export async function isSessionActive(id: string): Promise<boolean> {
	return useStore(async (client) => await client.get<string>(key(id)) === 'active', () => {
		const expires = memory.get(id);
		if (expires === undefined || expires <= Date.now()) {
			memory.delete(id);
			return false;
		}
		return true;
	});
}

export async function revokeSession(id: string): Promise<void> {
	await useStore(async (client) => { await client.del(key(id)); }, () => { memory.delete(id); });
}
