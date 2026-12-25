'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { Loader2, Mail } from 'lucide-react'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const supabase = createClient()
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/redirect`,
      })
      if (resetError) {
        setError(resetError.message)
        return
      }
      setDone(true)
    } catch {
      setError('ইমেইল পাঠানো যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#F7F9F8] px-4 py-12 text-slate-900">
      <div className="w-full max-w-md rounded-xl border border-slate-200/90 bg-white p-6 sm:p-8">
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
          className="text-2xl font-semibold tracking-tight text-slate-900"
          style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
        >
          পাসওয়ার্ড রিসেট করুন
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          আপনার নিবন্ধিত ইমেইল লিখুন — আমরা পাসওয়ার্ড পরিবর্তনের লিংক পাঠিয়ে দেব।
        </p>

        {done ? (
          <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-900">
            আপনার ইমেইল ইনবক্স চেক করুন — পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।
            <Link
              href="/login"
              className="mt-3 block font-semibold text-emerald-800 underline underline-offset-4"
            >
              লগইন পাতায় ফিরে যান
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                {error}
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                />
              </div>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              রিসেট লিংক পাঠান
            </button>
            <Link
              href="/login"
              className="block text-center text-sm font-semibold text-emerald-700 hover:underline hover:underline-offset-4"
            >
              লগইন পাতায় ফিরে যান
            </Link>
          </form>
        )}
      </div>
    </main>
  )
}
