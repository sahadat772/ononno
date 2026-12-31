import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  Box,
  CheckCircle2,
  FileText,
  Languages,
  Mic,
  Search,
} from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import SiteFooter from '@/components/shared/SiteFooter'

export const metadata: Metadata = {
  title: 'ইন্টারেক্টিভ এআই ও ৩ডি ল্যাব | অনন্য',
  description: 'প্র্যাকটিস টেস্ট, লাইভ ভয়েস শিক্ষক, লাইভ অনুবাদ, ডকুমেন্ট বিশ্লেষক, স্মার্ট সার্চ ও ৩ডি বিজ্ঞান ল্যাব।',
}

const LAB_TOOLS = [
  {
    href: '/practice-test',
    title: 'প্র্যাকটিস টেস্ট মোড',
    subtitle: 'তাৎক্ষণিক স্কোর ও ব্যাখ্যাসহ অনুশীলন',
    description:
      'বাংলা, ইংরেজি, গণিত, বিজ্ঞান, ICT ও ইসলামিক শিক্ষার প্রশ্নোত্তরে নিজেকে যাচাই করুন এবং প্রতিটি উত্তরের সাথে সাথেই ব্যাখ্যা জানুন।',
    action: 'টেস্ট শুরু করুন',
    icon: CheckCircle2,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  {
    href: '/voice-tutor',
    title: 'লাইভ ভয়েস শিক্ষক',
    subtitle: 'রিয়েল-টাইম বাংলা ও ইংরেজি কথোপকথন',
    description:
      'মাইক্রোফোন চালু করে সরাসরি প্রশ্ন করুন, গল্প শুনুন বা বিজ্ঞানের জটিল বিষয় ধাপে ধাপে কথা বলেই বুঝে নিন।',
    action: 'কথা বলা শুরু করুন',
    icon: Mic,
    accent: 'bg-emerald-50 text-emerald-800 border-emerald-100',
  },
  {
    href: '/live-translate',
    title: 'লাইভ স্পিচ অনুবাদক',
    subtitle: 'কথা বলার সাথে সাথেই কণ্ঠ অনুবাদ',
    description:
      'বাংলা, ইংরেজি, আরবি, হিন্দি বা যেকোনো ভাষায় বলুন — সাথে সাথেই নির্বাচিত ভাষায় কণ্ঠ ও লিখিত অনুবাদ পান।',
    action: 'অনুবাদ শুরু করুন',
    icon: Languages,
    accent: 'bg-teal-50 text-teal-700 border-teal-100',
  },
  {
    href: '/doc-analyzer',
    title: 'ডকুমেন্ট ও ফাইল বিশ্লেষক',
    subtitle: 'PDF, Word, Excel ও PowerPoint বিশ্লেষণ',
    description:
      'ক্লাস নোট, শিট বা স্লাইড আপলোড করে মূল সারসংক্ষেপ, গোছানো তথ্য-ছক এবং ফাইলের ওপর ভিত্তি করে প্রশ্নের উত্তর পান।',
    action: 'ফাইল আপলোড করুন',
    icon: FileText,
    accent: 'bg-sky-50 text-sky-700 border-sky-100',
  },
  {
    href: '/smart-search',
    title: 'স্মার্ট সার্চ ও ম্যাচ',
    subtitle: 'টেক্সট, ছবি ও অডিও দিয়ে পাঠ খোঁজা',
    description:
      'যেকোনো ভাবার্থ লিখে, বইয়ের পাতার ছবি তুলে বা অডিও রেকর্ড করে সাথে সাথেই সবচেয়ে প্রাসঙ্গিক কোর্স ও অধ্যায় খুঁজে পান।',
    action: 'খুঁজে দেখুন',
    icon: Search,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  },
  {
    href: '/lab-3d',
    title: '৩ডি বিজ্ঞান ল্যাব',
    subtitle: 'সৌরজগৎ অরারি ও পরমাণু মডেল',
    description:
      'ইন্টারেক্টিভ ৩ডি সৌরজগৎ এবং কার্বন-১২ পরমাণু মডেল ঘুরিয়ে, জুম করে এবং আলাদা স্তরে ভাগ করে সরাসরি পর্যবেক্ষণ করুন।',
    action: 'ল্যাব খুলুন',
    icon: Box,
    accent: 'bg-amber-50 text-amber-800 border-amber-100',
  },
]

export default function LabHubPage() {
  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
            Interactive Learning Lab
          </p>
          <h1
            className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            দেখে, শুনে ও অনুশীলন করে শেখার নতুন ল্যাব
          </h1>
          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            পাঠ্যবইয়ের ধারণাগুলো আরও প্রাণবন্ত করতে ব্যবহার করুন অনন্যর ছয়টি ইন্টারেক্টিভ টুল — এক জায়গায়।
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {LAB_TOOLS.map((tool) => {
            const Icon = tool.icon
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-7 transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border ${tool.accent}`}
                >
                  <Icon className="h-6 w-6" />
                </div>

                <h2
                  className="mt-5 text-xl font-bold text-slate-900 group-hover:text-emerald-800"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  {tool.title}
                </h2>
                <p className="mt-1 text-xs font-semibold text-emerald-700">
                  {tool.subtitle}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {tool.description}
                </p>

                <div className="mt-auto flex items-center gap-1.5 pt-6 text-sm font-semibold text-emerald-700">
                  <span>{tool.action}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            )
          })}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
