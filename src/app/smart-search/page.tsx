import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'
import SmartSearchClient from '@/components/lab/SmartSearchClient'

export const metadata: Metadata = {
  title: 'স্মার্ট সার্চ ও ম্যাচ | অনন্য',
  description: 'টেক্সট, ছবি বা অডিও দিয়ে মুহূর্তেই আপনার প্রয়োজনীয় পাঠ ও কোর্স খুঁজে নিন।',
}

export default function SmartSearchPage() {
  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 space-y-3">
          <Link
            href="/lab"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            এআই ল্যাবে ফিরুন
          </Link>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
            Smart Search &amp; Match
          </p>
          <h1
            className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            স্মার্ট সার্চ ও ম্যাচ
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            সাধারণ শব্দের বদলে ভাবার্থ, ছবি অথবা কণ্ঠের অডিও দিয়ে খুঁজুন — অনন্যর পাঠ্যক্রম থেকে সবচেয়ে মানানসই অধ্যায় ও কোর্স সাথে সাথে সাজিয়ে দেখানো হবে।
          </p>
        </div>

        <SmartSearchClient />
      </main>

      <SiteFooter />
    </div>
  )
}
