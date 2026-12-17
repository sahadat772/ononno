import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { createClient } from '@supabase/supabase-js'
import { rateLimit, rateLimitDefaults } from '@/lib/rateLimiter'

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!url || !key) return null
  return createClient(url, key)
}

/**
 * POST /api/session/start
 * Creates a login session for the verified Supabase user only.
 * Client-supplied body.user_id is ignored for identity.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized — login required' },
        { status: 401 },
      )
    }

    const rateError = await rateLimit(
      `session-start:${user.id}`,
      rateLimitDefaults.studentCreate,
    )
    if (rateError) return rateError

    let device_info = 'Unknown'
    try {
      const body = await req.json().catch(() => ({}))
      if (body && typeof body.device_info === 'string') {
        device_info = body.device_info.slice(0, 200)
      }
      // Deliberately ignore body.user_id — identity comes only from session
    } catch {
      /* empty body ok */
    }

    const adminSupabase = getServiceClient()
    if (!adminSupabase) {
      return NextResponse.json(
        { error: 'Server misconfigured' },
        { status: 500 },
      )
    }

    const user_id = user.id

    const { data, error } = await adminSupabase
      .from('user_sessions')
      .insert({
        user_id,
        device_info,
        login_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (error) {
      console.error('SESSION INSERT ERROR:', error.code)
      return NextResponse.json({ error: 'Session create failed' }, { status: 500 })
    }

    const { data: parentData } = await adminSupabase
      .from('parent_children')
      .select('parent_id')
      .eq('child_id', user_id)

    const { data: teacherData } = await adminSupabase
      .from('teacher_students')
      .select('teacher_id')
      .eq('student_id', user_id)

    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('full_name')
      .eq('id', user_id)
      .single()

    const studentName = profile?.full_name || 'Student'
    const recipients = [
      ...(parentData || []).map((p) => p.parent_id),
      ...(teacherData || []).map((t) => t.teacher_id),
    ]

    if (recipients.length > 0) {
      await adminSupabase.from('notifications').insert(
        recipients.map((recipient_id) => ({
          user_id: recipient_id,
          type: 'student_login',
          title: '🔔 Student Login',
          message: `${studentName} এইমাত্র login করেছে`,
          is_read: false,
        })),
      )
    }

    return NextResponse.json({ session_id: data.id }, { status: 200 })
  } catch {
    console.error('SESSION START ERROR')
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
