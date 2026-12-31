import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { ai } from '@/lib/gemini'
import {
  buildSearchableCatalog,
  cosineSimilarity,
  type SearchableItem,
} from '@/lib/smart-search-catalog'

export const runtime = 'nodejs'

const EMBEDDING_MODEL = 'gemini-embedding-2'
const MAX_IMAGE_BASE64_LEN = 7 * 1024 * 1024 // ~5 MB raw
const MAX_AUDIO_BASE64_LEN = 8 * 1024 * 1024 // ~6 MB raw

const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
])

const ALLOWED_AUDIO_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/aac',
])

const RequestSchema = z.object({
  query: z.string().trim().max(600).optional(),
  imageBase64: z.string().max(MAX_IMAGE_BASE64_LEN).optional(),
  imageMimeType: z.string().max(64).optional(),
  audioBase64: z.string().max(MAX_AUDIO_BASE64_LEN).optional(),
  audioMimeType: z.string().max(64).optional(),
  track: z.enum(['all', 'kids', 'primary', 'secondary']).optional().default('all'),
  topK: z.number().int().min(1).max(16).optional().default(8),
})

type CachedEmbedding = {
  item: SearchableItem
  vector: number[]
}

let catalogCache: CachedEmbedding[] | null = null
let catalogLoadPromise: Promise<CachedEmbedding[]> | null = null
let invalidKeyUntil = 0
let lastInvalidKeyLogAt = 0
const INVALID_KEY_COOLDOWN_MS = 60_000
const RATE_WINDOW_MS = 60_000
const RATE_LIMIT_MAX = 24
const rateMap = new Map<string, { count: number; resetAt: number }>()

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const existing = rateMap.get(ip)
  if (!existing || existing.resetAt <= now) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return true
  }
  if (existing.count >= RATE_LIMIT_MAX) return false
  existing.count += 1
  return true
}

function normalizeAudioMime(mime: string): string {
  const lower = mime.toLowerCase().split(';')[0].trim()
  if (lower === 'audio/mp3') return 'audio/mpeg'
  if (lower === 'audio/x-wav') return 'audio/wav'
  return lower
}

function stripDataUrlPrefix(input: string): string {
  const idx = input.indexOf(',')
  if (input.startsWith('data:') && idx !== -1) {
    return input.slice(idx + 1).trim()
  }
  return input.trim()
}

function averageNormalizedVectors(vectors: number[][]): number[] {
  const valid = vectors.filter((v) => v.length > 0)
  if (valid.length === 0) return []
  if (valid.length === 1) return valid[0]

  const dim = valid[0].length
  const acc = new Array<number>(dim).fill(0)
  for (const vec of valid) {
    if (vec.length !== dim) continue
    let norm = 0
    for (let i = 0; i < dim; i += 1) norm += vec[i] * vec[i]
    const inv = norm > 0 ? 1 / Math.sqrt(norm) : 0
    for (let i = 0; i < dim; i += 1) acc[i] += vec[i] * inv
  }
  let finalNorm = 0
  for (let i = 0; i < dim; i += 1) finalNorm += acc[i] * acc[i]
  if (finalNorm === 0) return valid[0]
  const invFinal = 1 / Math.sqrt(finalNorm)
  for (let i = 0; i < dim; i += 1) acc[i] *= invFinal
  return acc
}

async function loadCatalogEmbeddings(): Promise<CachedEmbedding[]> {
  if (catalogCache && catalogCache.length > 0) return catalogCache
  if (catalogLoadPromise) return catalogLoadPromise

  catalogLoadPromise = (async () => {
    const items = buildSearchableCatalog()
    const results: CachedEmbedding[] = []
    const CONCURRENCY = 5

    for (let start = 0; start < items.length; start += CONCURRENCY) {
      const batch = items.slice(start, start + CONCURRENCY)
      const settled = await Promise.all(
        batch.map(async (item) => {
          const res = await ai.models.embedContent({
            model: EMBEDDING_MODEL,
            contents: item.embeddingText,
          })
          const values = res.embeddings?.[0]?.values
          if (Array.isArray(values) && values.length > 0) {
            return { item, vector: values }
          }
          return null
        }),
      )
      for (const entry of settled) {
        if (entry) results.push(entry)
      }
    }

    if (results.length === 0) {
      throw new Error('Empty embeddings returned from gemini-embedding-2.')
    }
    catalogCache = results
    return results
  })()

  try {
    return await catalogLoadPromise
  } finally {
    catalogLoadPromise = null
  }
}

function isAuthKeyError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string; code?: number } | null
  const raw = typeof errObj?.message === 'string' ? errObj.message : ''
  const status =
    typeof errObj?.status === 'number'
      ? errObj.status
      : typeof errObj?.code === 'number'
        ? errObj.code
        : 0
  return (
    /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(raw) ||
    status === 401
  )
}

function logInvalidKeyOnce() {
  const now = Date.now()
  invalidKeyUntil = now + INVALID_KEY_COOLDOWN_MS
  if (now - lastInvalidKeyLogAt >= INVALID_KEY_COOLDOWN_MS) {
    lastInvalidKeyLogAt = now
    console.warn(
      '[smart-search] GEMINI_API_KEY invalid or unauthorized for embeddings — using catalog keyword search until a valid key is configured in Settings > Secrets.',
    )
  }
}

function scoreCatalogLexically(
  items: SearchableItem[],
  queryText: string,
  track: 'all' | 'kids' | 'primary' | 'secondary',
  topK: number,
) {
  const normalized = queryText.toLowerCase().trim()
  const tokens = Array.from(
    new Set(
      normalized
        .split(/[\s,.;:!?()[\]{}"'–—।/\\|]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2),
    ),
  )

  return items
    .filter((item) => track === 'all' || item.track === track)
    .map((item) => {
      const haystack = `${item.courseTitle} ${item.chapterTitle ?? ''} ${item.badge} ${item.summary} ${item.lessons.join(' ')} ${item.embeddingText}`.toLowerCase()
      const titleText = `${item.courseTitle} ${item.chapterTitle ?? ''} ${item.badge}`.toLowerCase()

      let score = 0
      if (normalized && haystack.includes(normalized)) score += 0.45
      if (normalized && titleText.includes(normalized)) score += 0.25

      if (tokens.length > 0) {
        let matched = 0
        let titleMatched = 0
        for (const token of tokens) {
          if (haystack.includes(token)) matched += 1
          if (titleText.includes(token)) titleMatched += 1
        }
        score += (matched / tokens.length) * 0.5
        score += (titleMatched / tokens.length) * 0.25
      }

      const clamped = Math.max(0, Math.min(0.98, score))
      return {
        id: item.id,
        type: item.type,
        courseSlug: item.courseSlug,
        courseTitle: item.courseTitle,
        chapterTitle: item.chapterTitle,
        track: item.track,
        badge: item.badge,
        image: item.image,
        summary: item.summary,
        lessons: item.lessons,
        score: Number(clamped.toFixed(4)),
        percent: Math.round(clamped * 100),
      }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
}

function classifyApiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string; code?: number } | null
  const status = typeof errObj?.status === 'number'
    ? errObj.status
    : typeof errObj?.code === 'number'
      ? errObj.code
      : 502
  const raw = typeof errObj?.message === 'string' ? errObj.message : 'Unknown error'

  if (status === 400 || /API_KEY_INVALID|API key not valid/i.test(raw)) {
    return { status: 400, message: 'অনুরোধ বা API কী যাচাই করা যায়নি। Settings > Secrets দেখুন।' }
  }
  if (status === 403 || /PERMISSION_DENIED/i.test(raw)) {
    return { status: 403, message: 'এই মডেলের জন্য অনুমতি পাওয়া যায়নি। Settings > Secrets পরীক্ষা করুন।' }
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(raw)) {
    return { status: 429, message: 'অতিরিক্ত অনুরোধ হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।' }
  }
  return { status: status >= 400 && status < 600 ? status : 502, message: 'স্মার্ট সার্চ সেবাটি এই মুহূর্তে সাড়া দিচ্ছে না। পরে আবার চেষ্টা করুন।' }
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'অনেকবার খোঁজা হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।' },
      { status: 429 },
    )
  }

  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim())

  let json: unknown
  try {
    json = await req.json()
  } catch {
    return NextResponse.json({ error: 'অবৈধ অনুরোধ ফরম্যাট।' }, { status: 400 })
  }

  const parsed = RequestSchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'ইনপুট ডেটা যাচাই করা যায়নি। ফাইল সাইজ ও টেক্সট সীমা দেখুন।' },
      { status: 400 },
    )
  }

  const { query, imageBase64, imageMimeType, audioBase64, audioMimeType, track, topK } =
    parsed.data

  const hasText = Boolean(query && query.length > 0)
  const hasImage = Boolean(imageBase64 && imageMimeType)
  const hasAudio = Boolean(audioBase64 && audioMimeType)

  if (!hasText && !hasImage && !hasAudio) {
    return NextResponse.json(
      { error: 'কমপক্ষে একটি প্রশ্ন, ছবি অথবা অডিও ক্লিপ দিন।' },
      { status: 400 },
    )
  }

  const allItems = buildSearchableCatalog()
  const keyInCooldown = Date.now() < invalidKeyUntil

  if (!hasGeminiKey || keyInCooldown) {
    if (hasText && query) {
      const results = scoreCatalogLexically(allItems, query, track, topK)
      return NextResponse.json({
        model: 'catalog-keyword-fallback',
        mode: 'keyword',
        notice: 'বৈধ GEMINI_API_KEY কনফিগার করা না থাকায় এখন সরাসরি কোর্স ক্যাটালগের শব্দ-ভিত্তিক অনুসন্ধান দেখানো হচ্ছে। সম্পূর্ণ সেমান্টিক ও ছবি/অডিও সার্চের জন্য Settings > Secrets-এ বৈধ API কী যোগ করুন।',
        modalities: ['text'],
        totalIndexed: allItems.length,
        results,
      })
    }
    return NextResponse.json(
      { error: 'ছবি বা অডিও সার্চের জন্য Settings > Secrets-এ একটি বৈধ GEMINI_API_KEY প্রয়োজন।' },
      { status: 503 },
    )
  }

  const queryContents: Array<
    string | { inlineData: { data: string; mimeType: string } }
  > = []
  const matchedModalities: Array<'text' | 'image' | 'audio'> = []

  if (hasText && query) {
    queryContents.push(query)
    matchedModalities.push('text')
  }

  if (hasImage && imageBase64 && imageMimeType) {
    const cleanMime = imageMimeType.toLowerCase().split(';')[0].trim()
    if (!ALLOWED_IMAGE_TYPES.has(cleanMime)) {
      return NextResponse.json(
        { error: 'শুধু PNG, JPEG অথবা WEBP ছবি আপলোড করুন।' },
        { status: 400 },
      )
    }
    queryContents.push({
      inlineData: {
        data: stripDataUrlPrefix(imageBase64),
        mimeType: cleanMime,
      },
    })
    matchedModalities.push('image')
  }

  if (hasAudio && audioBase64 && audioMimeType) {
    const cleanMime = normalizeAudioMime(audioMimeType)
    if (!ALLOWED_AUDIO_TYPES.has(cleanMime)) {
      return NextResponse.json(
        { error: 'অসমর্থিত অডিও ফরম্যাট। MP3, WAV, WebM অথবা OGG ব্যবহার করুন।' },
        { status: 400 },
      )
    }
    queryContents.push({
      inlineData: {
        data: stripDataUrlPrefix(audioBase64),
        mimeType: cleanMime,
      },
    })
    matchedModalities.push('audio')
  }

  try {
    const [catalog, queryRes] = await Promise.all([
      loadCatalogEmbeddings(),
      ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: queryContents.length === 1 ? queryContents[0] : queryContents,
      }),
    ])

    const queryVectors = (queryRes.embeddings ?? [])
      .map((e) => e.values ?? [])
      .filter((v) => v.length > 0)

    if (queryVectors.length === 0) {
      return NextResponse.json(
        { error: 'ইনপুট থেকে এমবেডিং তৈরি করা যায়নি।' },
        { status: 502 },
      )
    }

    const queryVec = averageNormalizedVectors(queryVectors)

    const ranked = catalog
      .filter((entry) => track === 'all' || entry.item.track === track)
      .map((entry) => {
        const rawScore = cosineSimilarity(queryVec, entry.vector)
        const clamped = Math.max(0, Math.min(1, rawScore))
        return {
          id: entry.item.id,
          type: entry.item.type,
          courseSlug: entry.item.courseSlug,
          courseTitle: entry.item.courseTitle,
          chapterTitle: entry.item.chapterTitle,
          track: entry.item.track,
          badge: entry.item.badge,
          image: entry.item.image,
          summary: entry.item.summary,
          lessons: entry.item.lessons,
          score: Number(clamped.toFixed(4)),
          percent: Math.round(clamped * 100),
        }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)

    return NextResponse.json({
      model: EMBEDDING_MODEL,
      modalities: matchedModalities,
      totalIndexed: catalog.length,
      results: ranked,
    })
  } catch (error) {
    if (isAuthKeyError(error)) {
      logInvalidKeyOnce()
      if (hasText && query) {
        const results = scoreCatalogLexically(allItems, query, track, topK)
        return NextResponse.json({
          model: 'catalog-keyword-fallback',
          mode: 'keyword',
          notice: 'বৈধ GEMINI_API_KEY কনফিগার করা না থাকায় এখন সরাসরি কোর্স ক্যাটালগের শব্দ-ভিত্তিক অনুসন্ধান দেখানো হচ্ছে। সম্পূর্ণ সেমান্টিক ও ছবি/অডিও সার্চের জন্য Settings > Secrets-এ বৈধ API কী যোগ করুন।',
          modalities: ['text'],
          totalIndexed: allItems.length,
          results,
        })
      }
      return NextResponse.json(
        { error: 'ছবি বা অডিও সার্চের জন্য Settings > Secrets-এ একটি বৈধ GEMINI_API_KEY প্রয়োজন।' },
        { status: 503 },
      )
    }

    console.warn('[smart-search] embedContent error:', error instanceof Error ? error.message : String(error))
    const mapped = classifyApiError(error)
    return NextResponse.json({ error: mapped.message }, { status: mapped.status })
  }
}
