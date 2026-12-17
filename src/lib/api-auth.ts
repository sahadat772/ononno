import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { UserRole } from '@/types/database'

export type AuthSuccess = {
    supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>
    user: { id: string; email?: string }
    role: UserRole
}

export type AuthResult = AuthSuccess | { error: NextResponse }

export async function requireRole(allowedRoles: UserRole[]): Promise<AuthResult> {
    const supabase = await createServerSupabaseClient()
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
        return {
            error: NextResponse.json(
                { error: 'এই কাজটি করতে আগে লগইন করুন।' },
                { status: 401 },
            ),
        }
    }

    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, role')
        .eq('id', user.id)
        .single()

    if (profileError || !profile || !allowedRoles.includes(profile.role as UserRole)) {
        return {
            error: NextResponse.json(
                { error: 'এই কাজটি করার অনুমতি আপনার নেই।' },
                { status: 403 },
            ),
        }
    }

    return { supabase, user, role: profile.role as UserRole }
}

/**
 * Application-layer student data access check.
 * Allowed: self, admin, linked parent (parent_children), assigned teacher (teacher_students).
 * Deny by default. Does not claim Supabase RLS is verified or sufficient alone.
 */
export async function assertCanAccessStudent(
    auth: AuthSuccess,
    studentId: string,
): Promise<null | NextResponse> {
    if (!studentId || typeof studentId !== 'string') {
        return NextResponse.json({ error: 'Invalid student id' }, { status: 400 })
    }

    if (auth.user.id === studentId) return null
    if (auth.role === 'admin') return null

    if (auth.role === 'parent') {
        const { data } = await auth.supabase
            .from('parent_children')
            .select('child_id')
            .eq('parent_id', auth.user.id)
            .eq('child_id', studentId)
            .maybeSingle()
        if (data) return null
    }

    if (auth.role === 'teacher') {
        const { data } = await auth.supabase
            .from('teacher_students')
            .select('student_id')
            .eq('teacher_id', auth.user.id)
            .eq('student_id', studentId)
            .maybeSingle()
        if (data) return null
    }

    return NextResponse.json(
        { error: 'এই শিক্ষার্থীর তথ্য দেখার অনুমতি নেই।' },
        { status: 403 },
    )
}
