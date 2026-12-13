import { RateLimitError, type RateLimitMeta } from '@/lib/api/errors';

export interface RateLimitRule {
  id: string;
  maxRequests: number;
  windowMs: number;
}

export const RATE_LIMIT_RULES = {
  authLogin: {
    id: 'auth-login',
    maxRequests: 10,
    windowMs: 15 * 60 * 1000,
  },
  adminLogin: {
    id: 'admin-login',
    maxRequests: 6,
    windowMs: 15 * 60 * 1000,
  },
  authRegister: {
    id: 'auth-register',
    maxRequests: 5,
    windowMs: 60 * 60 * 1000,
  },
  authRecovery: {
    id: 'auth-recovery',
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  },
  contactForm: {
    id: 'contact-form',
    maxRequests: 8,
    windowMs: 10 * 60 * 1000,
  },
  newsletterForm: {
    id: 'newsletter-form',
    maxRequests: 10,
    windowMs: 15 * 60 * 1000,
  },
  researchDownload: {
    id: 'research-pdf',
    maxRequests: 30,
    windowMs: 5 * 60 * 1000,
  },
  marketLiveRead: {
    id: 'market-live-read',
    maxRequests: 60,
    windowMs: 60 * 1000,
  },
} as const satisfies Record<string, RateLimitRule>;

interface SlidingBucket {
  timestamps: number[];
  expiresAtMs: number;
}

const MAX_STORE_ENTRIES = 10_000;
const bucketStore = new Map<string, SlidingBucket>();

/**
 * Extracts a bounded client identifier from standard proxy/edge headers.
 */
export function extractClientIdentifier(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const candidate =
    forwardedFor?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('cf-connecting-ip')?.trim() ||
    'local-anonymous';

  return candidate.slice(0, 128) || 'local-anonymous';
}

function pruneExpiredBuckets(nowMs: number): void {
  if (bucketStore.size < MAX_STORE_ENTRIES) {
    return;
  }

  for (const [key, bucket] of bucketStore) {
    if (bucket.expiresAtMs <= nowMs) {
      bucketStore.delete(key);
    }
  }

  // If the map stays saturated after expiry cleanup, evict oldest entries (FIFO in Map).
  while (bucketStore.size >= MAX_STORE_ENTRIES) {
    const oldestKey = bucketStore.keys().next().value;
    if (!oldestKey) {
      break;
    }
    bucketStore.delete(oldestKey);
  }
}

export interface RateLimitDecision extends RateLimitMeta {
  allowed: boolean;
  headers: Record<string, string>;
}

/**
 * Sliding-window per-instance rate limiter. For multi-region serverless
 * scaling beyond single warm isolates, swap the Map backend with Upstash/Redis.
 */
export function consumeRateLimit(
  clientIdentifier: string,
  rule: RateLimitRule,
  nowMs = Date.now()
): RateLimitDecision {
  pruneExpiredBuckets(nowMs);

  const storeKey = `${rule.id}:${clientIdentifier}`;
  const windowStart = nowMs - rule.windowMs;
  const existing = bucketStore.get(storeKey);
  const recent = existing
    ? existing.timestamps.filter((stamp) => stamp > windowStart)
    : [];

  if (recent.length >= rule.maxRequests) {
    const earliest = recent[0] ?? nowMs;
    const resetAtMs = earliest + rule.windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));
    bucketStore.set(storeKey, {
      timestamps: recent,
      expiresAtMs: resetAtMs,
    });

    return {
      allowed: false,
      limit: rule.maxRequests,
      remaining: 0,
      resetAtMs,
      retryAfterSeconds,
      headers: {
        'Retry-After': String(retryAfterSeconds),
        'X-RateLimit-Limit': String(rule.maxRequests),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.ceil(resetAtMs / 1000)),
      },
    };
  }

  recent.push(nowMs);
  const resetAtMs = (recent[0] ?? nowMs) + rule.windowMs;
  bucketStore.set(storeKey, {
    timestamps: recent,
    expiresAtMs: resetAtMs,
  });

  const remaining = Math.max(0, rule.maxRequests - recent.length);
  const retryAfterSeconds = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));

  return {
    allowed: true,
    limit: rule.maxRequests,
    remaining,
    resetAtMs,
    retryAfterSeconds,
    headers: {
      'X-RateLimit-Limit': String(rule.maxRequests),
      'X-RateLimit-Remaining': String(remaining),
      'X-RateLimit-Reset': String(Math.ceil(resetAtMs / 1000)),
    },
  };
}

/**
 * Enforces a route rate limit and throws RateLimitError (HTTP 429) on breach.
 */
export function enforceRateLimit(
  request: Request,
  rule: RateLimitRule,
  message?: string
): RateLimitDecision {
  const clientId = extractClientIdentifier(request);
  const decision = consumeRateLimit(clientId, rule);
  if (!decision.allowed) {
    throw new RateLimitError(
      {
        limit: decision.limit,
        remaining: decision.remaining,
        resetAtMs: decision.resetAtMs,
        retryAfterSeconds: decision.retryAfterSeconds,
      },
      message
    );
  }
  return decision;
}

export function resetRateLimitStoreForTests(): void {
  bucketStore.clear();
}
