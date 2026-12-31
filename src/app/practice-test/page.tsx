import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'
import PracticeTestClient from '@/components/practice/PracticeTestClient'

export const metadata: Metadata = {
  title: 'প্র্যাকটিস টেস্ট মোড | অনন্য',
  description: 'তাৎক্ষণিক স্কোর ও সহজ বাংলা ব্যাখ্যাসহ বাংলা, ইংরেজি, গণিত, বিজ্ঞান, ICT ও ইসলামিক শিক্ষার ইন্টারেক্টিভ অনুশীলন।',
}

export default function PracticeTestPage() {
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
            Interactive Practice Test
          </p>
          <h1
            className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            ইন্টারেক্টিভ প্র্যাকটিস টেস্ট
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            বিষয় ও শ্রেণি স্তর বেছে নিয়ে অনুশীলন শুরু করুন — প্রতিটি প্রশ্নের উত্তর দেওয়ার সাথে সাথেই সঠিক ফলাফল ও বিস্তারিত ব্যাখ্যা পাবেন।
          </p>
        </div>

        <PracticeTestClient />
      </main>

      <SiteFooter />
    </div>
  )
}
