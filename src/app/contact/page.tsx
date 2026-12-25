'use client'

import { FormEvent, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Send,
} from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'
import TypewriterText from '@/components/ui/TypewriterText'

const CONTACT_HEADING = ['আমাদের সাথে যোগাযোগ করুন']

const CONTACT_OPTIONS = [
  {
    icon: Mail,
    title: 'ইমেইল',
    detail: 'support@ononno.com.bd',
    helper: 'যেকোনো প্রশ্ন বা পরামর্শ',
    href: 'mailto:support@ononno.com.bd',
  },
  {
    icon: MessageCircle,
    title: 'হোয়াটসঅ্যাপ',
    detail: '+880 1615680137',
    helper: 'দ্রুত সহায়তার জন্য',
    href: 'https://wa.me/8801615680137',
  },
  {
    icon: MapPin,
    title: 'অবস্থান',
    detail: 'ঢাকা, বাংলাদেশ',
    helper: 'সারাদেশে অনলাইন সেবা',
    href: '#contact-form',
  },
]

const inputClass =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', website: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [referenceId, setReferenceId] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const name = form.name.trim()
    const email = form.email.trim()
    const message = form.message.trim()

    if (name.length < 2) {
      setError('অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।')
      return
    }
    if (message.length < 10) {
      setError('অনুগ্রহ করে অন্তত ১০ অক্ষরে আপনার বার্তা লিখুন।')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          subject: form.subject.trim(),
          message,
          website: form.website,
        }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean
        id?: string
        error?: string
      }

      if (!response.ok || !data.ok) {
        setError(data.error || 'বার্তা পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।')
        return
      }

      setReferenceId(data.id || 'RECEIVED')
    } catch {
      setError('নেটওয়ার্ক সমস্যার কারণে বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-slate-500">
              <span>সহায়তা</span>
              <span aria-hidden="true" className="mx-2 text-slate-300">
                ·
              </span>
              <span>অনন্য টিম</span>
            </p>
            <h1
              className="mt-3 text-balance font-semibold leading-tight tracking-tight text-slate-900"
              style={{
                fontFamily: '"Noto Serif Bengali", Georgia, serif',
                fontSize: 'clamp(2rem, 3.5vw, 2.75rem)',
              }}
            >
              <TypewriterText texts={CONTACT_HEADING} mode="once" speed={42} delay={80} />
            </h1>
            <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-slate-600">
              কোর্স, অ্যাকাউন্ট বা পড়াশোনা সংক্রান্ত যেকোনো প্রশ্ন আমাদের লিখে জানান। আমরা দ্রুত
              উত্তর দেওয়ার চেষ্টা করি।
            </p>

            <div className="mt-8 divide-y divide-slate-200/80 border-y border-slate-200/80">
              {CONTACT_OPTIONS.map((option) => {
                const Icon = option.icon
                const isExternal = option.href.startsWith('http')
                return (
                  <a
                    key={option.title}
                    href={option.href}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    className="group flex items-center gap-4 py-4 transition-colors hover:text-emerald-700"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-emerald-700">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">
                        {option.title}
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-slate-600">
                        {option.detail}
                        <span className="hidden text-slate-400 sm:inline"> · {option.helper}</span>
                      </span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-emerald-700"
                      aria-hidden="true"
                    />
                  </a>
                )
              })}
            </div>

            <div className="mt-6 flex items-center gap-3 text-sm text-slate-600">
              <Clock3 className="h-4.5 w-4.5 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-slate-900">সাপোর্ট সময়:</strong> প্রতিদিন
                সকাল ৯টা থেকে রাত ১০টা
              </span>
            </div>
          </div>

          <div
            id="contact-form"
            className="rounded-xl border border-slate-200/90 bg-white p-6 sm:p-8 lg:col-span-7"
          >
            {!referenceId ? (
              <form onSubmit={handleSubmit} noValidate>
                <h2
                  className="text-xl font-semibold text-slate-900"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  একটি বার্তা পাঠান
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  নিচের ফর্মটি পূরণ করলে আমাদের দল আপনার ইমেইলে উত্তর পাঠাবে।
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    {error}
                  </div>
                )}

                {/* Honeypot anti-spam field */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm((curr) => ({ ...curr, website: e.target.value }))}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">
                    আপনার নাম *
                    <input
                      type="text"
                      required
                      placeholder="যেমন: তানজিলা ইসলাম"
                      value={form.name}
                      onChange={(e) => setForm((curr) => ({ ...curr, name: e.target.value }))}
                      className={`${inputClass} h-11`}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    ইমেইল ঠিকানা *
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm((curr) => ({ ...curr, email: e.target.value }))}
                      className={`${inputClass} h-11`}
                    />
                  </label>
                </div>

                <label className="mt-4 block text-sm font-medium text-slate-700">
                  বিষয় (ঐচ্ছিক)
                  <input
                    type="text"
                    placeholder="যেমন: কোর্স ভর্তি বা অ্যাকাউন্ট সহায়তা"
                    value={form.subject}
                    onChange={(e) => setForm((curr) => ({ ...curr, subject: e.target.value }))}
                    className={`${inputClass} h-11`}
                  />
                </label>

                <label className="mt-4 block text-sm font-medium text-slate-700">
                  আপনার বার্তা *
                  <textarea
                    required
                    rows={5}
                    placeholder="আপনার প্রশ্ন বা পরামর্শ সংক্ষেপে লিখুন..."
                    value={form.message}
                    onChange={(e) => setForm((curr) => ({ ...curr, message: e.target.value }))}
                    className={`${inputClass} resize-none`}
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      পাঠানো হচ্ছে...
                    </>
                  ) : (
                    <>
                      বার্তা পাঠান
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-10 text-center"
              >
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </span>
                <h2
                  className="mt-5 text-2xl font-semibold text-slate-900"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  আপনার বার্তাটি গ্রহণ করা হয়েছে
                </h2>
                <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-slate-600">
                  ধন্যবাদ। আমাদের দল খুব দ্রুত আপনার সাথে ইমেইলে যোগাযোগ করবে।
                </p>
                <p className="mt-4 font-mono text-xs text-slate-500 tabular-nums">
                  রেফারেন্স নম্বর: {referenceId}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReferenceId(null)
                    setError('')
                    setForm({ name: '', email: '', subject: '', message: '', website: '' })
                  }}
                  className="mt-7 inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-700 hover:text-emerald-700"
                >
                  আরেকটি বার্তা লিখুন
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
