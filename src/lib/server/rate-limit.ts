import { createHash } from 'node:crypto';
import { dev } from '$app/env';
import { UPSTASH_REDIS_REST_TOKEN, UPSTASH_REDIS_REST_URL } from '$app/env/private';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

/**
 * Named rate-limit buckets. Every surface gets its own namespace so that,
 * e.g., blog-preview renders can never consume the login budget (the old
 * single-bucket limiter keyed only by IP did exactly that).
 */
export const RATE_LIMITS = {
	/** Failed-or-not login attempts for one IP + email pair. Reset on success. */
	loginIpEmail: { limit: 5, windowMs: 15 * 60_000 },
	/** All login attempts from one IP, any email. */
	loginIp: { limit: 20, windowMs: 15 * 60_000 },
	/** All login attempts against one email, any IP (distributed brute force). */
	loginEmail: { limit: 20, windowMs: 60 * 60_000 },
	/** Authenticated blog preview renders. */
	render: { limit: 30, windowMs: 30_000 },
	/** Public read APIs. */
	publicApi: { limit: 120, windowMs: 30_000 },
	/** Admin APIs and authenticated mutations. */
	adminApi: { limit: 180, windowMs: 30_000 },
	/** MCP endpoint (before/without a valid key this is the only brake). */
	mcp: { limit: 60, windowMs: 30_000 }
} as const;

export type RateLimitName = keyof typeof RATE_LIMITS;

export interface RateLimitResult {
	success: boolean;
	limit: number;
	remaining: number;
	/** Epoch ms when the current window resets. */
	resetAt: number;
	retryAfterSeconds: number;
}

function windowLabel(windowMs: number): `${number} s` | `${number} m` | `${number} h` {
	if (windowMs % 3_600_000 === 0) return `${windowMs / 3_600_000} h`;
	if (windowMs % 60_000 === 0) return `${windowMs / 60_000} m`;
	return `${Math.round(windowMs / 1000)} s`;
}

const redisConfigured = Boolean(UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN);

let redis: Redis | undefined;
const limiters = new Map<RateLimitName, Ratelimit>();

if (redisConfigured) {
	redis = new Redis({
		url: UPSTASH_REDIS_REST_URL!,
		token: UPSTASH_REDIS_REST_TOKEN!
	});
	for (const [name, cfg] of Object.entries(RATE_LIMITS) as [RateLimitName, (typeof RATE_LIMITS)[RateLimitName]][]) {
		limiters.set(
			name,
			new Ratelimit({
				redis,
				limiter: Ratelimit.slidingWindow(cfg.limit, windowLabel(cfg.windowMs)),
				prefix: `rl:${name}`,
				// Blocked identifiers are remembered per-instance so a flood
				// does not turn into a Redis bill.
				ephemeralCache: new Map()
			})
		);
	}
} else if (!dev) {
	// Never silently degrade: in-memory limiting on serverless is per-instance
	// and therefore much weaker. It still beats no limiting at all.
	console.error(
		'[rate-limit] UPSTASH_REDIS_REST_URL/TOKEN not configured in production; falling back to per-instance in-memory limiting'
	);
}

// --- In-memory fallback (development, or Redis outage) -----------------------

interface MemoryRecord {
	count: number;
	resetAt: number;
}

const memory = new Map<string, MemoryRecord>();
const MEMORY_CAP = 10_000;

function memoryCheck(name: RateLimitName, identifier: string): RateLimitResult {
	const cfg = RATE_LIMITS[name];
	const key = `${name}:${identifier}`;
	const now = Date.now();

	if (memory.size > MEMORY_CAP) {
		for (const [k, v] of memory) {
			if (now >= v.resetAt) memory.delete(k);
		}
		// Still oversized after pruning expired entries: drop oldest insertions
		// so a flood of distinct identifiers cannot grow this map unbounded.
		while (memory.size > MEMORY_CAP) {
			const oldest = memory.keys().next().value;
			if (oldest === undefined) break;
			memory.delete(oldest);
		}
	}

	let record = memory.get(key);
	if (!record || now >= record.resetAt) {
		record = { count: 0, resetAt: now + cfg.windowMs };
		memory.set(key, record);
	}
	record.count += 1;

	const success = record.count <= cfg.limit;
	return {
		success,
		limit: cfg.limit,
		remaining: Math.max(0, cfg.limit - record.count),
		resetAt: record.resetAt,
		retryAfterSeconds: success ? 0 : Math.max(1, Math.ceil((record.resetAt - now) / 1000))
	};
}

/**
 * Consume one token from the named bucket for `identifier`.
 * Redis-backed in production; in-memory fallback otherwise or on Redis error.
 */
export async function checkRateLimit(
	name: RateLimitName,
	identifier: string
): Promise<RateLimitResult> {
	const limiter = limiters.get(name);
	if (limiter) {
		try {
			const result = await limiter.limit(identifier);
			return {
				success: result.success,
				limit: result.limit,
				remaining: result.remaining,
				resetAt: result.reset,
				retryAfterSeconds: result.success
					? 0
					: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000))
			};
		} catch (error) {
			console.error(`[rate-limit] Redis check failed for ${name}, using in-memory fallback:`, error);
		}
	}
	return memoryCheck(name, identifier);
}

/** Clear a bucket for an identifier (e.g. after a successful login). */
export async function resetRateLimit(name: RateLimitName, identifier: string): Promise<void> {
	memory.delete(`${name}:${identifier}`);
	const limiter = limiters.get(name);
	if (limiter) {
		try {
			await limiter.resetUsedTokens(identifier);
		} catch (error) {
			console.error(`[rate-limit] Redis reset failed for ${name}:`, error);
		}
	}
}

/** Hash an email before using it as a limiter identifier (no PII in Redis keys). */
export function emailIdentifier(email: string): string {
	return createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
}

/**
 * Best-effort client IP. `getClientAddress()` is authoritative on Vercel;
 * the forwarded header is only a local/proxy fallback and is length-capped.
 */
export function clientIp(request: Request, getClientAddress?: () => string): string {
	try {
		const ip = getClientAddress?.();
		if (ip && ip !== 'unknown') return ip.slice(0, 45);
	} catch {
		// Some adapters throw outside a request context.
	}
	const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
	return forwarded ? forwarded.slice(0, 45) : 'unknown';
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
	return {
		'Retry-After': String(result.retryAfterSeconds),
		'X-RateLimit-Limit': String(result.limit),
		'X-RateLimit-Remaining': String(result.remaining),
		'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000))
	};
}
