'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, BookOpen, Menu, X } from 'lucide-react'
import SiteFooter from '@/components/shared/SiteFooter'
import { COURSES, type CourseCatalogItem } from '@/lib/courses-catalog'

type TrackFilter = 'all' | 'kids' | 'primary' | 'secondary'

const FILTER_TABS: { id: TrackFilter; label: string }[] = [
  { id: 'all', label: 'সব কোর্স' },
  { id: 'kids', label: 'কিডস জোন' },
  { id: 'primary', label: 'প্রাইমারি' },
  { id: 'secondary', label: 'সেকেন্ডারি ও HSC' },
]

const COURSE_IMAGE_MAP: Record<string, string> = {
  'kids-gk': '/images/course-kids-zone.jpg',
  'secondary-stem': '/images/course-secondary-stem.jpg',
}

const KEY_METRICS = [
  { value: '১০০+', label: 'প্রকাশিত ও রিভিউড পাঠ' },
  { value: '১ম–১২শ', label: 'NCTB শ্রেণিভিত্তিক কাঠামো' },
  { value: '১৩,৬০০+', label: 'তালিকাভুক্ত শিক্ষার্থী' },
  { value: '০ টাকা', label: 'অসচ্ছল শিক্ষার্থীদের জন্য' },
]

const LEARNING_STEPS = [
  {
    number: '01',
    title: 'শ্রেণি ও বিষয় নির্বাচন',
    description:
      'নার্সারি থেকে দ্বাদশ শ্রেণি পর্যন্ত শিক্ষার্থীর উপযোগী NCTB বিষয় ও কিডস জোন থেকে সহজভাবে শুরু করুন।',
  },
  {
    number: '02',
    title: 'রিভিউড পাঠ ও ব্যাখ্যা',
    description:
      'প্রতিটি পাঠ যাচাই ও অনুমোদনের পরই প্রকাশ করা হয়—শিক্ষার্থীরা সবসময় নির্ভরযোগ্য ও স্পষ্ট ব্যাখ্যা পায়।',
  },
  {
    number: '03',
    title: 'কুইজ ও ভয়েস অনুশীলন',
    description:
      'পাঠ শেষে ছোট কুইজ, শব্দার্থ ও বাংলা ভয়েস সহায়তার মাধ্যমে নিজের গতিতে অনুশীলন করার সুযোগ।',
  },
  {
    number: '04',
    title: 'অগ্রগতি ও অভিভাবক রিপোর্ট',
    description:
      'দৈনিক অধ্যয়নের সময়, সমাপ্ত পাঠ ও দুর্বল বিষয়গুলো অভিভাবক ড্যাশবোর্ডে পরিষ্কারভাবে দেখা যায়।',
  },
]

const CLASS_QUICK_LINKS = [
  { label: 'প্রথম শ্রেণি', sub: 'Class One', slug: 'class-one' },
  { label: 'প্রাইমারি প্যাকেজ (১ম–৫ম)', sub: 'Primary NCTB', slug: 'primary-nctb' },
  { label: 'বিজ্ঞান ও গণিত (৬ষ্ঠ–১০ম)', sub: 'Secondary STEM', slug: 'secondary-stem' },
  { label: 'HSC তথ্য ও যোগাযোগ প্রযুক্তি', sub: 'HSC ICT', slug: 'hsc-ict' },
]

const TESTIMONIALS = [
  {
    name: 'ফারজানা আক্তার',
    role: 'অভিভাবক · তৃতীয় শ্রেণির শিক্ষার্থী, ঢাকা',
    quote:
      'সারাদিন অফিসের পরও ছেলের পড়া নিয়ে দুশ্চিন্তা থাকত। অনন্য-এর সাজানো পাঠ ও কুইজ দেখে এখন সন্ধ্যায় ঘরে বসেই সহজে পড়াতে পারি।',
  },
  {
    name: 'ড. জিল্লুর রহমান',
    role: 'শিক্ষা গবেষক ও শিক্ষক, চট্টগ্রাম',
    quote:
      'পাঠগুলো সরাসরি NCTB কাঠামো অনুসরণ করে এবং প্রকাশের আগে রিভিউ হয়—এটি শিক্ষার্থীদের পাশাপাশি শিক্ষকদের প্রস্তুতিতেও সহায়ক।',
  },
  {
    name: 'নীলিমা হাসান',
    role: 'অভিভাবক · নার্সারি শিক্ষার্থী, সিলেট',
    quote:
      'ভয়েস ও খেলার মতো ছোট ধাপ থাকায় আমার বাচ্চা নিজে থেকেই আগ্রহ নিয়ে বাংলা ও গণিতের প্রাথমিক বিষয়গুলো শিখছে।',
  },
]

const reveal = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.12 },
  transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
}

/** Hard navigation for auth routes — avoids stale SW / client router edge cases */
function AuthAnchor({
  href,
  className,
  children,
}: {
  href: '/login' | '/register'
  className?: string
  children: React.ReactNode
}) {
  return (
    <a href={href} className={className}>
      {children}
    </a>
  )
}

function ResilientPhoto({
  src,
  alt,
  className,
  fallbackTitle,
}: {
  src: string
  alt: string
  className?: string
  fallbackTitle: string
}) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-stone-100 to-emerald-100/60 p-6 text-center text-emerald-900 ${className ?? ''}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="mb-2 h-8 w-8 text-emerald-700/70" strokeWidth={1.5} />
        <span className="text-sm font-medium">{fallbackTitle}</span>
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}

function matchesFilter(course: CourseCatalogItem, filter: TrackFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'kids') return course.slug === 'kids-gk'
  if (filter === 'primary') return course.slug === 'class-one' || course.slug === 'primary-nctb'
  return course.slug === 'secondary-stem' || course.slug === 'hsc-ict'
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeFilter, setActiveFilter] = useState<TrackFilter>('all')

  const filteredCourses = COURSES.filter((course) => matchesFilter(course, activeFilter))

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      {/* Top Navigation — strict 3-zone contract */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-emerald-600"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/logo-icon.png"
              alt="অনন্য লোগো"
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

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#courses"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-emerald-700 hover:underline hover:underline-offset-4"
            >
              কোর্সসমূহ
            </a>
            <a
              href="#path"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-emerald-700 hover:underline hover:underline-offset-4"
            >
              শেখার পথ
            </a>
            <a
              href="#features"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-emerald-700 hover:underline hover:underline-offset-4"
            >
              কেন অনন্য
            </a>
            <a
              href="#testimonials"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-emerald-700 hover:underline hover:underline-offset-4"
            >
              মতামত
            </a>
            <AuthAnchor
              href="/login"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-emerald-700 hover:underline hover:underline-offset-4"
            >
              লগইন
            </AuthAnchor>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex shrink-0 items-center gap-2">
            <AuthAnchor
              href="/register"
              className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              শুরু করুন
            </AuthAnchor>
            <button
              type="button"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 md:hidden"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {menuOpen && (
          <nav
            aria-label="মোবাইল নেভিগেশন"
            className="border-t border-slate-200 bg-white px-4 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              <a
                href="#courses"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-50"
              >
                কোর্সসমূহ
              </a>
              <a
                href="#path"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-50"
              >
                শেখার পথ
              </a>
              <a
                href="#features"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-50"
              >
                কেন অনন্য
              </a>
              <a
                href="#testimonials"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-50"
              >
                মতামত
              </a>
              <AuthAnchor
                href="/login"
                className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-50"
              >
                লগইন
              </AuthAnchor>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero Section — Balanced 2-column editorial split */}
        <section className="border-b border-slate-200/70 bg-white">
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pb-20 lg:pt-16">
            <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-medium text-slate-500">
                  <span>NCTB পাঠ্যক্রম</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300">
                    ·
                  </span>
                  <span>ইসলামিক শিক্ষা</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300">
                    ·
                  </span>
                  <span>বাংলাদেশ</span>
                </p>

                <h1
                  className="mt-4 max-w-xl text-balance font-semibold leading-[1.2] tracking-tight text-slate-900"
                  style={{
                    fontFamily: '"Noto Serif Bengali", Georgia, serif',
                    fontSize: 'clamp(2.25rem, 4.1vw, 3.5rem)',
                  }}
                >
                  স্কুল যাবে ঘরে, প্রতিটি পাঠ নিজের গতিতে
                </h1>

                <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-slate-600 sm:text-[1.0625rem]">
                  নার্সারি থেকে দ্বাদশ শ্রেণি পর্যন্ত রিভিউড NCTB পাঠ, কুইজ, বাংলা ভয়েস সহায়তা এবং
                  ইসলামিক শিক্ষা—সবকিছু এক নিরাপদ বাংলা প্ল্যাটফর্মে।
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <AuthAnchor
                    href="/register"
                    className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                  >
                    বিনামূল্যে শুরু করুন
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </AuthAnchor>
                  <a
                    href="#courses"
                    className="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-semibold text-slate-700 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-emerald-700 hover:decoration-emerald-700"
                  >
                    কোর্সগুলো দেখুন
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full overflow-hidden rounded-xl border border-slate-200/80 bg-stone-100">
                  <ResilientPhoto
                    src="/images/hero-home-learning.jpg"
                    alt="বাংলাদেশি শিক্ষার্থী আলোময় পড়ার টেবিলে বই ও নোট নিয়ে পড়াশোনা করছে"
                    fallbackTitle="ঘরে বসে নিরাপদ পড়াশোনা"
                    className="aspect-[16/10] h-full w-full object-cover object-center lg:aspect-auto"
                  />
                </div>
              </div>
            </div>

            {/* Key metrics strip — full-width row below hero split */}
            <div className="mt-12 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-slate-200/80 pt-8 sm:grid-cols-4">
              {KEY_METRICS.map((metric) => (
                <div key={metric.label}>
                  <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-[1.75rem]">
                    {metric.value}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{metric.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Courses & Tracks Section — Filterable using real catalog data */}
        <section id="courses" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 md:flex-row md:items-end">
            <div>
              <h2
                className="text-balance text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
                style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
              >
                জনপ্রিয় কোর্স ও শ্রেণিভিত্তিক পাঠ
              </h2>
              <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-slate-600 sm:text-base">
                প্রতিটি কোর্সে অধ্যায়ভিত্তিক পাঠ, অনুশীলন কুইজ ও অগ্রগতি ট্র্যাকিং যুক্ত আছে।
              </p>
            </div>

            {/* Interactive filter controls (segmented buttons) */}
            <div
              role="tablist"
              aria-label="কোর্স ফিল্টার"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/60 p-1"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`min-h-9 shrink-0 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course, index) => {
              const photo = COURSE_IMAGE_MAP[course.slug]
              const isWide = activeFilter === 'all' && index === 0
              return (
                <motion.article
                  key={course.slug}
                  {...reveal}
                  className={`group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-colors hover:border-emerald-600/40 ${
                    isWide ? 'md:col-span-2 lg:col-span-2 lg:flex-row' : ''
                  }`}
                >
                  {photo ? (
                    <div
                      className={`overflow-hidden bg-stone-100 ${
                        isWide ? 'lg:w-1/2 lg:shrink-0' : 'aspect-[4/3]'
                      }`}
                    >
                      <ResilientPhoto
                        src={photo}
                        alt={course.titleBn}
                        fallbackTitle={course.titleBn}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between border-b border-slate-100 bg-[#F4F7F5] px-6 py-5">
                      <span className="text-xs font-medium text-slate-500">
                        {course.badge} · {course.language}
                      </span>
                      <p
                        className="mt-3 text-xl font-semibold text-slate-900"
                        style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                      >
                        {course.shortTitle}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        <span>{course.badge}</span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">
                          ·
                        </span>
                        <span className="tabular-nums">{course.lessonsCount}টি পাঠ</span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">
                          ·
                        </span>
                        <span className="tabular-nums">{course.enrolled} শিক্ষার্থী</span>
                      </p>

                      <h3
                        className="mt-2.5 text-lg font-semibold leading-snug text-slate-900 sm:text-xl"
                        style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                      >
                        <Link
                          href={`/courses/${course.slug}`}
                          className="transition-colors hover:text-emerald-700"
                        >
                          {course.titleBn}
                        </Link>
                      </h3>

                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                        {course.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                      <span className="text-xs text-slate-500">{course.type}</span>
                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-800"
                      >
                        বিস্তারিত দেখুন
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>

          {/* Quiet quick-jump strip for direct class navigation */}
          <div className="mt-10 grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {CLASS_QUICK_LINKS.map((item) => (
              <Link
                key={item.slug}
                href={`/courses/${item.slug}`}
                className="flex items-center justify-between gap-3 px-1 py-4 transition-colors hover:text-emerald-700 sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.sub}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {/* Learning Path Section — matches #path anchor in SiteFooter */}
        <section id="path" className="border-y border-slate-200/80 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="flex flex-col justify-center lg:col-span-6">
                <h2
                  className="text-balance text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  কীভাবে ধাপে ধাপে শেখা হয়
                </h2>
                <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-slate-600 sm:text-base">
                  অনন্য-তে কোনো অগোছালো কনটেন্ট নেই—পাঠ্যবই থেকে যাচাইকৃত অধ্যায়ভিত্তিক শেখার
                  প্রক্রিয়া।
                </p>

                <ol className="mt-8 divide-y divide-slate-200/90 border-t border-slate-200/90">
                  {LEARNING_STEPS.map((step) => (
                    <li key={step.number} className="grid grid-cols-[2.5rem_1fr] gap-4 py-5">
                      <span className="font-mono text-sm font-medium text-emerald-700 tabular-nums">
                        {step.number}.
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full overflow-hidden rounded-xl border border-slate-200/80 bg-stone-100">
                  <ResilientPhoto
                    src="/images/family-learning-moment.jpg"
                    alt="মা ও সন্তান বাসায় পড়ার টেবিলে বই ও ট্যাবলেট নিয়ে একসাথে শিখছেন"
                    fallbackTitle="অভিভাবকের তত্ত্বাবধানে নিরাপদ শিক্ষা"
                    className="aspect-[4/3] h-full w-full object-cover object-center lg:aspect-auto"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Pillars / Asymmetric Bento — matches #features anchor in SiteFooter */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl">
            <h2
              className="text-balance text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              একাডেমিক ও নৈতিক শিক্ষার সমন্বয়
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              শুধু পরীক্ষার প্রস্তুতি নয়—শিশুদের নৈতিক গঠন, শুদ্ধ উচ্চারণ ও সবার জন্য সমান শিক্ষার
              সুযোগই অনন্য-এর মূল লক্ষ্য।
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Primary feature card with photograph */}
            <motion.div
              {...reveal}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white lg:col-span-7"
            >
              <div className="aspect-[16/9] overflow-hidden bg-stone-100">
                <ResilientPhoto
                  src="/images/course-islamic-study.jpg"
                  alt="কাঠের রেহালে খোলা কুরআন ও শান্ত সকালের আলো"
                  fallbackTitle="ইসলামিক শিক্ষা মডিউল"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    কুরআন তাফসীর · তাজউইদ · হাদিস ও দুআ
                  </p>
                  <h3
                    className="mt-2 text-xl font-semibold text-slate-900 sm:text-2xl"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    ইসলামিক শিক্ষা ও দৈনন্দিন আমল
                  </h3>
                  <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-slate-600 sm:text-base">
                    কুরআন ও সহীহ হাদিসের আলোকে সহজ বাংলায় ব্যাখ্যা, আরবি হরফের উচ্চারণ অনুশীলন,
                    দুআ সংগ্রহ ও সাপ্তাহিক অধ্যয়ন মূল্যায়ন।
                  </p>
                </div>
                <div className="mt-6">
                  <AuthAnchor
                    href="/register"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    ইসলামিক শিক্ষা শুরু করুন
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </AuthAnchor>
                </div>
              </div>
            </motion.div>

            {/* Stacked editorial pillars */}
            <div className="flex flex-col divide-y divide-slate-200/90 rounded-xl border border-slate-200/90 bg-white lg:col-span-5">
              <div className="flex flex-1 flex-col justify-center p-6 sm:p-7">
                <h3
                  className="text-lg font-semibold text-slate-900"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  সবার জন্য বিনামূল্যে অ্যাক্সেসের সুযোগ
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  এতিম, দরিদ্র ও প্রতিবন্ধী শিক্ষার্থীরা আবেদন করে অনুমোদন সাপেক্ষে সম্পূর্ণ
                  বিনামূল্যে এক বছরের পূর্ণ অ্যাক্সেস পেতে পারেন।
                </p>
                <div className="mt-4">
                  <Link
                    href="/free-access"
                    className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    ফ্রি অ্যাক্সেসের জন্য আবেদন করুন
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-center p-6 sm:p-7">
                <h3
                  className="text-lg font-semibold text-slate-900"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  AI সহায়তায় ব্যক্তিগত পাঠ পরিকল্পনা
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  কুইজের ফলাফল বিশ্লেষণ করে কোন অধ্যায়ে বেশি চর্চা দরকার তা চিহ্নিত করে এবং
                  শিক্ষার্থীর শ্রেণি অনুযায়ী সহজ বাংলায় সহায়তা দেয়।
                </p>
              </div>

              <div className="flex flex-1 flex-col justify-center p-6 sm:p-7">
                <h3
                  className="text-lg font-semibold text-slate-900"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  শিক্ষার্থী, অভিভাবক ও শিক্ষকের আলাদা প্যানেল
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  অভিভাবকরা সন্তানের অগ্রগতি ও সাপ্তাহিক সারাংশ দেখতে পারেন এবং শিক্ষকরা সহজেই
                  শিক্ষার্থীদের সেশন ও দুর্বলতা পর্যবেক্ষণ করতে পারেন।
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials Section — attributable voices without left-border clichés */}
        <section id="testimonials" className="border-t border-slate-200/80 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2
              className="text-balance text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              অভিভাবক ও শিক্ষকদের অভিজ্ঞতা
            </h2>

            <div className="mt-10 grid gap-8 border-t border-slate-200/80 pt-10 md:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <motion.figure key={item.name} {...reveal} className="flex flex-col justify-between">
                  <blockquote className="text-base leading-relaxed text-slate-700">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="mt-6 border-t border-slate-100 pt-4">
                    <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.role}</p>
                  </figcaption>
                </motion.figure>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Conversion Band */}
        <section className="border-t border-slate-200/80 bg-[#F0F5F2] py-16 sm:py-20">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
            <div className="max-w-xl">
              <h2
                className="text-balance text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
                style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
              >
                আজই শুরু করুন প্রথম পাঠ
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                কয়েক সেকেন্ডেই অ্যাকাউন্ট তৈরি করে আপনার শ্রেণির রিভিউড NCTB পাঠ ও কুইজ যাচাই
                করুন।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <AuthAnchor
                href="/register"
                className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                রেজিস্ট্রেশন করুন
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </AuthAnchor>
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                যোগাযোগ করুন
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
