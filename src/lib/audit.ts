import { createClient } from '@supabase/supabase-js'

export type AuditMeta = Record<string, unknown>

export async function audit(eventType: string, userId: string, meta: AuditMeta = {}, ip?: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!url || !key) {
    console.warn('Audit skipped because Supabase service role is not configured.')
    return
  }

  try {
    const adminSupabase = createClient(url, key)
    await adminSupabase.from('audit_logs').insert({
      user_id: userId,
      action: eventType,
      resource: eventType,
      payload: meta,
      ip,
    })
  } catch (error) {
    console.error('Audit log failed:', error)
  }
}
