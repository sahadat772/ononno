'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import AuthAdventurePanel from '@/components/auth/AuthAdventurePanel'
import { Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react'

type UserRole = 'student' | 'parent' | 'teacher'

const CLASS_OPTIONS = [
  { value: 'nursery', label: 'নার্সারি' },
  { value: 'kg', label: 'কেজি' },
  { value: 'class_1', label: 'প্রথম শ্রেণি' },
  { value: 'class_2', label: 'দ্বিতীয় শ্রেণি' },
  { value: 'class_3', label: 'তৃতীয় শ্রেণি' },
  { value: 'class_4', label: 'চতুর্থ শ্রেণি' },
  { value: 'class_5', label: 'পঞ্চম শ্রেণি' },
  { value: 'class_6', label: 'ষষ্ঠ শ্রেণি' },
  { value: 'class_7', label: 'সপ্তম শ্রেণি' },
  { value: 'class_8', label: 'অষ্টম শ্রেণি' },
  { value: 'class_9', label: 'নবম শ্রেণি' },
  { value: 'class_10', label: 'দশম শ্রেণি' },
  { value: 'class_11', label: 'একাদশ শ্রেণি' },
  { value: 'class_12', label: 'দ্বাদশ শ্রেণি' },
]

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'শিক্ষার্থী' },
  { value: 'parent', label: 'অভিভাবক' },
  { value: 'teacher', label: 'শিক্ষক' },
]

/** Public registration — Student / Parent / Teacher only. Admin is invite-only. */
export default function RegisterPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm: '',
    role: 'student' as UserRole,
    class_level: 'class_5',
  })

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (form.full_name.trim().length < 2) {
      setError('অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।')
      return
    }
    if (!form.email.includes('@')) {
      setError('অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন।')
      return
    }
    if (form.password.length < 6) {
      setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।')
      return
    }
    if (form.password !== form.confirm) {
      setError('দুটি পাসওয়ার্ড একরকম হয়নি।')
      return
    }
    if (!['student', 'parent', 'teacher'].includes(form.role)) {
      setError('অনুগ্রহ করে সঠিক ভূমিকা নির্বাচন করুন।')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            full_name: form.full_name.trim(),
            role: form.role,
          },
          emailRedirectTo: `${window.location.origin}/auth/redirect`,
        },
      })
      if (signUpError) {
        setError(
          /already|registered|exists/i.test(signUpError.message)
            ? 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে — লগইন করুন।'
            : signUpError.message,
        )
        return
      }

      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          role: form.role,
        })

        if (form.role === 'student') {
          await supabase.from('student_profiles').upsert({
            user_id: data.user.id,
            class_level: form.class_level,
            unlocked_class_level: form.class_level,
          })
        }
        if (form.role === 'parent') {
          await supabase.from('parent_profiles').upsert({
            user_id: data.user.id,
          })
        }
      }

      if (data.session) {
        router.push(`/auth/welcome?role=${form.role}`)
        router.refresh()
      } else {
        router.push('/login?registered=1')
      }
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

  return (
    <main className="flex min-h-dvh bg-[#F7F9F8] text-slate-900">
      <div className="flex flex-1 flex-col justify-center px-5 py-10 sm:px-10 lg:order-1 lg:px-14">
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
            নতুন অ্যাকাউন্ট তৈরি করুন
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            কয়েক মুহূর্তেই নিবন্ধন করে আপনার শ্রেণির রিভিউড পাঠ শুরু করুন।
          </p>

          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <label className="block text-sm font-medium text-slate-700">
              পূর্ণ নাম
              <div className="relative mt-1.5">
                <User
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="আপনার পূর্ণ নাম লিখুন"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                />
              </div>
            </label>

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
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                />
              </div>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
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
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="কমপক্ষে ৬ অক্ষর"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-9 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <label className="block text-sm font-medium text-slate-700">
                পাসওয়ার্ড নিশ্চিত করুন
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={form.confirm}
                    onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                    placeholder="আবার লিখুন"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-9 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-slate-400 hover:text-slate-700"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-slate-700">আপনার ভূমিকা</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {ROLE_OPTIONS.map((r) => {
                  const active = form.role === r.value
                  return (
                    <label
                      key={r.value}
                      className={`flex min-h-10 cursor-pointer items-center justify-center rounded-lg border px-2 text-sm font-medium transition-colors ${
                        active
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={r.value}
                        checked={active}
                        onChange={() => setForm({ ...form, role: r.value })}
                        className="sr-only"
                      />
                      {r.label}
                    </label>
                  )
                })}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                অ্যাডমিন অ্যাকাউন্ট কেবল আমন্ত্রণের মাধ্যমে তৈরি করা হয়।
              </p>
            </fieldset>

            {form.role === 'student' && (
              <label className="block text-sm font-medium text-slate-700">
                শ্রেণি নির্বাচন করুন
                <select
                  value={form.class_level}
                  onChange={(e) => setForm({ ...form, class_level: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-700"
                >
                  {CLASS_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-500">
                  নির্বাচিত শ্রেণির পাঠ প্রথমে আনলক থাকবে; উত্তীর্ণ হলে পরবর্তী শ্রেণি খুলবে।
                </p>
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              অ্যাকাউন্ট তৈরি করুন
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-600">
            ইতোমধ্যে অ্যাকাউন্ট আছে?{' '}
            <Link
              href="/login"
              className="font-semibold text-emerald-700 hover:underline hover:underline-offset-4"
            >
              লগইন করুন
            </Link>
          </p>
        </div>
      </div>

      <div className="hidden lg:order-2 lg:block lg:w-[44%]">
        <AuthAdventurePanel variant="register" />
      </div>
    </main>
  )
}
