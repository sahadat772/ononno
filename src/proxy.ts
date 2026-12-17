import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

function getSupabaseAnonKey() {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    ''
  )
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = getSupabaseAnonKey()
  if (!url || !key) {
    return supabaseResponse
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        )
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  // Login না থাকলে dashboard এ যেতে দেবে না
  if (pathname.startsWith('/dashboard') && !user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Non-admin cannot open admin UI (APIs still use requireRole)
  if (user && pathname.startsWith('/dashboard/admin')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()

    if (profile?.role !== 'admin') {
      const dest =
        profile?.role === 'teacher'
          ? '/dashboard/teacher'
          : profile?.role === 'parent'
            ? '/dashboard/parent'
            : '/dashboard/student'
      return NextResponse.redirect(new URL(dest, request.url))
    }
  }

  // Login/Register এ থাকলে role-redirect page এ পাঠাও
  if ((pathname === '/login' || pathname === '/register') && user) {
    return NextResponse.redirect(new URL('/auth/redirect', request.url))
  }

  // Login হলে session start — forward auth cookies so identity is server-verified
  if (user && pathname === '/auth/redirect') {
    const sessionCheckUrl = new URL('/api/session/start', request.url)
    const cookieHeader = request.headers.get('cookie') || ''
    fetch(sessionCheckUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      // Identity is taken only from session cookies on the server; body has no user_id
      body: JSON.stringify({
        device_info: request.headers.get('user-agent') || 'unknown',
      }),
    }).catch(() => {})
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
