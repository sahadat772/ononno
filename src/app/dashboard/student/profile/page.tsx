import { createServerSupabaseClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import StudentProfileHub from '@/components/profile/StudentProfileHub'

export default async function StudentProfile() {
  let profileData: Record<string, string> | null = null
  let studentProfile: {
    class_level?: string | null
    gender?: string | null
    school_name?: string | null
  } | null = null
  let shouldRedirect = false

  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      shouldRedirect = true
    } else {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()
      profileData = (profile as Record<string, string> | null) ?? null

      // Prefer full student row; fall back if optional columns missing in DB
      const full = await supabase
        .from('student_profiles')
        .select('class_level, gender, school_name')
        .eq('user_id', user.id)
        .maybeSingle()

      if (full.error) {
        const basic = await supabase
          .from('student_profiles')
          .select('class_level, gender')
          .eq('user_id', user.id)
          .maybeSingle()
        studentProfile = basic.data
      } else {
        studentProfile = full.data
      }
    }
  } catch (e) {
    console.error('[student/profile]', e)
  }

  if (shouldRedirect) {
    redirect('/login')
  }

  return (
    <StudentProfileHub
      profile={profileData}
      studentExtra={studentProfile}
    />
  )
}
