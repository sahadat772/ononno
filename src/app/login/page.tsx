'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import AuthAdventurePanel from '@/components/auth/AuthAdventurePanel'
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'

const emptySubscribe = () => () => {}

function useQueryParam(key: string): string | null {
  return useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return new URLSearchParams(window.location.search).get(key)
      } catch {
        return null
      }
    },
    () => null,
  )
}

export default function LoginPage() {
  const router = useRouter()
  const queryError = useQueryParam('error')
  const registeredFlag = useQueryParam('registered')
  const redirectTarget = useQueryParam('redirect')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  const displayedError = error || (queryError ? queryError : '')
  const justRegistered = registeredFlag === '1' && !displayedError

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const supabase = createClient()
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (authError) {
        const msg = authError.message || ''
        if (/confirm|verify/i.test(msg)) {
          setError('অনুগ্রহ করে আপনার ইমেইল ভেরিফাই করুন — ইনবক্স চেক করুন।')
        } else if (/invalid|credentials|password/i.test(msg)) {
          setError('ইমেইল বা পাসওয়ার্ড সঠিক নয়।')
        } else {
          setError(msg || 'লগইন করা যায়নি। আবার চেষ্টা করুন।')
        }
        return
      }
      const safeRedirect =
        redirectTarget && redirectTarget.startsWith('/') && !redirectTarget.startsWith('//')
          ? redirectTarget
          : '/auth/redirect'
      router.push(safeRedirect)
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (/Missing Supabase|NEXT_PUBLIC_SUPABASE/i.test(msg)) {
        setError('সার্ভার কনফিগারেশন অনুপস্থিত — অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।')
      } else {
        setError('একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true)
    setError('')
    try {
      const supabase = createClient()
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/redirect`,
        },
      })
      if (oauthError) {
        setError('Google লগইন এখনো চালু হয়নি — ইমেইল দিয়ে লগইন করুন।')
      }
    } catch {
      setError('Google লগইন সম্পন্ন হয়নি।')
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <main className="flex min-h-dvh bg-[#F7F9F8] text-slate-900">
      <div className="hidden lg:block lg:w-[44%]">
        <AuthAdventurePanel variant="login" />
      </div>

      <div className="flex flex-1 flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200/90 bg-white p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/logo-icon.png"
                alt="অনন্য"
                width={32}
                height={32}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-lg object-cover"
              />
              <span
                className="text-lg font-bold tracking-tight text-slate-900"
                style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
              >
                অনন্য
              </span>
            </Link>
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 transition-colors hover:text-emerald-700"
            >
              হোমে ফিরুন
            </Link>
          </div>

          <h1
            className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            স্বাগতম, লগইন করুন
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            আপনার শেখার ড্যাশবোর্ডে ফিরে যেতে ইমেইল ও পাসওয়ার্ড লিখুন।
          </p>

          {justRegistered && (
            <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              আপনার অ্যাকাউন্ট তৈরি হয়েছে — এখন লগইন করুন।
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {displayedError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                {displayedError}
              </div>
            )}

            <label className="block text-sm font-medium text-slate-700">
              ইমেইল ঠিকানা
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                />
              </div>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              পাসওয়ার্ড
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="আপনার পাসওয়ার্ড"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition-colors hover:text-slate-700"
                  aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-4 text-xs">
              <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                মনে রাখুন
              </label>
              <Link
                href="/forgot-password"
                className="font-semibold text-emerald-700 hover:underline hover:underline-offset-4"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              লগইন করুন
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">অথবা</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={() => void handleGoogle()}
            disabled={googleLoading}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <span className="text-sm font-bold text-slate-700" aria-hidden="true">
                G
              </span>
            )}
            Google দিয়ে চালিয়ে যান
          </button>

          <p className="mt-7 text-center text-sm text-slate-600">
            নতুন ব্যবহারকারী?{' '}
            <Link
              href="/register"
              className="font-semibold text-emerald-700 hover:underline hover:underline-offset-4"
            >
              অ্যাকাউন্ট তৈরি করুন
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
