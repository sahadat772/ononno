import crypto from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/rateLimiter'
import { createServiceRoleClient } from '@/lib/supabase-admin'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function sanitizeSingleLine(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return ''
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen)
}

function sanitizeMessage(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return ''
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLen)
}

/**
 * POST /api/contact
 * Public contact inquiry endpoint — rate-limited, strictly validated,
 * persists to Supabase `contact_messages` when configured and available.
 */
export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'unknown'

    const limited = await rateLimit(`contact:${ip}`, {
      tokens: 8,
      windowSeconds: 600,
      message: 'অনেক বেশি অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
    })
    if (limited) return limited

    let body: Record<string, unknown>
    try {
      const parsed = await req.json()
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json(
          { error: 'সঠিক তথ্য পাঠানো হয়নি।' },
          { status: 400 },
        )
      }
      body = parsed as Record<string, unknown>
    } catch {
      return NextResponse.json(
        { error: 'অনুরোধের তথ্য পড়া যায়নি।' },
        { status: 400 },
      )
    }

    // Honeypot check — quietly accept spam submissions without storing
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({ ok: true, id: crypto.randomUUID(), stored: false })
    }

    const name = sanitizeSingleLine(body.name, 120)
    const email = sanitizeSingleLine(body.email, 200).toLowerCase()
    const subject = sanitizeSingleLine(body.subject, 160) || 'সাধারণ জিজ্ঞাসা'
    const message = sanitizeMessage(body.message, 3000)

    if (name.length < 2) {
      return NextResponse.json(
        { error: 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।' },
        { status: 400 },
      )
    }

    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { error: 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।' },
        { status: 400 },
      )
    }

    if (message.length < 10) {
      return NextResponse.json(
        { error: 'অনুগ্রহ করে অন্তত ১০ অক্ষরে আপনার বার্তা লিখুন।' },
        { status: 400 },
      )
    }

    const referenceId = `MSG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
    const receivedAt = new Date().toISOString()

    let stored = false
    try {
      const hasSupabaseConfig = Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
          (process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
            process.env.SUPABASE_SERVICE_KEY?.trim()),
      )

      if (hasSupabaseConfig) {
        const supabase = createServiceRoleClient()
        const { error: dbError } = await supabase.from('contact_messages').insert({
          reference_id: referenceId,
          name,
          email,
          subject,
          message,
          status: 'new',
          created_at: receivedAt,
        })
        if (!dbError) {
          stored = true
        } else {
          console.warn('[api/contact] supabase insert skipped:', dbError.code || 'db_error')
        }
      }
    } catch {
      console.warn('[api/contact] supabase persistence unavailable')
    }

    console.info('[api/contact] received', {
      referenceId,
      receivedAt,
      stored,
      subjectLength: subject.length,
      messageLength: message.length,
    })

    return NextResponse.json(
      {
        ok: true,
        id: referenceId,
        stored,
        receivedAt,
      },
      { status: 201 },
    )
  } catch {
    console.error('[api/contact] unexpected error')
    return NextResponse.json(
      { error: 'বার্তা পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।' },
      { status: 500 },
    )
  }
}
