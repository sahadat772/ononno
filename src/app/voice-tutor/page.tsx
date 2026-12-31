import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'
import VoiceTutorClient from '@/components/lab/VoiceTutorClient'

export const metadata: Metadata = {
  title: 'লাইভ ভয়েস শিক্ষক | অনন্য',
  description: 'সরাসরি কথা বলে বাংলা ও ইংরেজিতে পড়ার সাহায্য নিন রিয়েল-টাইম ভয়েস টিউটরের সাথে।',
}

export default function VoiceTutorPage() {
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
            Live Voice Conversation
          </p>
          <h1
            className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            লাইভ ভয়েস শিক্ষক
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            মাইক্রোফোন চালু করে সরাসরি প্রশ্ন করুন। সাথে সাথেই প্রাকৃতিক কণ্ঠে উত্তর পাবেন এবং কথার মাঝেই নতুন প্রশ্ন করে থামাতে পারবেন।
          </p>
        </div>

        <VoiceTutorClient />
      </main>

      <SiteFooter />
    </div>
  )
}
