import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'
import DocAnalyzerClient from '@/components/lab/DocAnalyzerClient'

export const metadata: Metadata = {
  title: 'ডকুমেন্ট ও ফাইল বিশ্লেষক | অনন্য',
  description: 'PDF, Word, Excel বা PowerPoint ফাইল আপলোড করে সারসংক্ষেপ, স্ট্রাকচার্ড ডেটা ও প্রশ্নোত্তর পান।',
}

export default function DocAnalyzerPage() {
  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      <PublicHeader />

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 space-y-3">
          <Link
            href="/lab"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            এআই ল্যাবে ফিরুন
          </Link>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
            Analyze Docs &amp; Files
          </p>
          <h1
            className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            ডকুমেন্ট ও ফাইল বিশ্লেষক
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            যেকোনো PDF, Word, Excel অথবা PowerPoint ফাইল আপলোড করুন — মূল সারসংক্ষেপ, গোছানো তথ্য-ছক এবং ফাইলের ওপর ভিত্তি করে সরাসরি প্রশ্নের উত্তর পান।
          </p>
        </div>

        <DocAnalyzerClient />
      </main>

      <SiteFooter />
    </div>
  )
}
