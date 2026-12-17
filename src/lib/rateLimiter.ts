import { NextResponse } from 'next/server'

type Bucket = {
  tokens: number
  lastRefill: number
}

type RateLimitOptions = {
  tokens: number
  windowSeconds: number
  message?: string
}

/**
 * Process-local token bucket.
 *
 * On multi-instance serverless (e.g. Vercel) this Map is NOT shared across
 * instances. Limits apply per instance only. This is not distributed rate
 * limiting. A shared store (Redis/Upstash KV) would be required for cluster-wide
 * limits; do not treat this implementation as providing that guarantee.
 */
const globalRateMap = new Map<string, Bucket>()

function getBucket(key: string, capacity: number, windowSeconds: number): Bucket {
  const now = Date.now()
  const existing = globalRateMap.get(key)

  if (!existing || now - existing.lastRefill >= windowSeconds * 1000) {
    const bucket = { tokens: capacity, lastRefill: now }
    globalRateMap.set(key, bucket)
    return bucket
  }

  return existing
}

export async function rateLimit(
  key: string,
  options: RateLimitOptions,
): Promise<null | NextResponse> {
  const { tokens, windowSeconds, message } = options
  const bucket = getBucket(key, tokens, windowSeconds)

  if (bucket.tokens <= 0) {
    return NextResponse.json(
      {
        error: message || 'অনুরোধ সীমা অতিক্রম করেছে — পরে আবার চেষ্টা করুন।',
      },
      { status: 429 },
    )
  }

  bucket.tokens -= 1
  return null
}

export const rateLimitDefaults = {
  studentCreate: { tokens: 10, windowSeconds: 3600 },
  childCreate: { tokens: 20, windowSeconds: 86400 },
  adminAI: { tokens: 30, windowSeconds: 86400 },
  /** Per-user AI generation budget (ml / lesson / content routes) */
  aiGenerate: { tokens: 20, windowSeconds: 3600 },
  notificationSend: { tokens: 200, windowSeconds: 86400 },
}
