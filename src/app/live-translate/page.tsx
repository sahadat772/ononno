import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'
import LiveTranslateClient from '@/components/lab/LiveTranslateClient'

export const metadata: Metadata = {
  title: 'লাইভ স্পিচ অনুবাদক | অনন্য',
  description: 'কথা বলার সাথে সাথেই আপনার পছন্দের ভাষায় রিয়েল-টাইম কণ্ঠ অনুবাদ শুনুন ও পড়ুন।',
}

export default function LiveTranslatePage() {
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
            Live Translation
          </p>
          <h1
            className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            লাইভ স্পিচ অনুবাদক
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            বাংলা, ইংরেজি, আরবি, হিন্দি বা অন্য যেকোনো ভাষায় সরাসরি কথা বলুন — সাথে সাথেই নির্বাচিত ভাষায় কণ্ঠ অনুবাদ শুনতে ও লিখিত রূপ দেখতে পারবেন।
          </p>
        </div>

        <LiveTranslateClient />
      </main>

      <SiteFooter />
    </div>
  )
}
