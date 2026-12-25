'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Search, X } from 'lucide-react'
import ResilientPhoto from '@/components/shared/ResilientPhoto'
import TypewriterText from '@/components/ui/TypewriterText'
import {
  COURSES,
  getCourseImage,
  getCourseTrack,
  type CourseTrack,
} from '@/lib/courses-catalog'

type TrackFilter = 'all' | CourseTrack

const FILTER_TABS: { id: TrackFilter; label: string }[] = [
  { id: 'all', label: 'সব কোর্স' },
  { id: 'kids', label: 'কিডস জোন' },
  { id: 'primary', label: 'প্রাইমারি' },
  { id: 'secondary', label: 'সেকেন্ডারি ও HSC' },
]

const CATALOG_HEADING_TEXTS = ['শ্রেণিভিত্তিক সব কোর্স']

export default function CoursesCatalogClient() {
  const [activeFilter, setActiveFilter] = useState<TrackFilter>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return COURSES.filter((course) => {
      const trackOk = activeFilter === 'all' || getCourseTrack(course.slug) === activeFilter
      if (!trackOk) return false
      if (!q) return true
      const haystack = [
        course.titleBn,
        course.titleEn,
        course.shortTitle,
        course.summary,
        course.badge,
        course.type,
        ...course.chapters.map((ch) => ch.title),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [activeFilter, query])

  return (
    <>
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="text-xs font-medium text-slate-500">
            <span>NCTB পাঠ্যক্রম</span>
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            <span className="tabular-nums">{COURSES.length}টি কোর্স</span>
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            <span>বাংলা মাধ্যম</span>
          </p>

          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1
                className="text-balance font-semibold leading-tight tracking-tight text-slate-900"
                style={{
                  fontFamily: '"Noto Serif Bengali", Georgia, serif',
                  fontSize: 'clamp(2rem, 3.6vw, 3rem)',
                }}
              >
                <TypewriterText texts={CATALOG_HEADING_TEXTS} mode="once" speed={42} delay={80} />
              </h1>
              <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-slate-600">
                নার্সারি থেকে দ্বাদশ শ্রেণি পর্যন্ত রিভিউড পাঠ, অধ্যায়ভিত্তিক অনুশীলন কুইজ ও
                অগ্রগতি ট্র্যাকিংসহ আপনার উপযোগী কোর্সটি খুঁজে নিন।
              </p>
            </div>

            {/* Real working search input */}
            <div className="w-full max-w-sm">
              <label htmlFor="course-search" className="sr-only">
                কোর্স খুঁজুন
              </label>
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="course-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="কোর্স বা বিষয় লিখুন..."
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-700"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="খোঁজ পরিষ্কার করুন"
                    className="absolute right-2 grid h-7 w-7 place-items-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Filter tabs */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-6">
            <div
              role="tablist"
              aria-label="কোর্স বিভাগ"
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

            <p className="text-sm text-slate-500 tabular-nums">
              {filtered.length}টি কোর্স দেখানো হচ্ছে
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
            <h2
              className="text-xl font-semibold text-slate-900"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              কোনো কোর্স খুঁজে পাওয়া যায়নি
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              ভিন্ন কোনো শব্দ লিখে চেষ্টা করুন অথবা সব ফিল্টার রিসেট করুন।
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveFilter('all')
                setQuery('')
              }}
              className="mt-6 inline-flex min-h-10 items-center justify-center rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              সব কোর্স দেখুন
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course) => (
              <article
                key={course.slug}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-colors hover:border-emerald-600/40"
              >
                <Link href={`/courses/${course.slug}`} className="block aspect-[4/3] overflow-hidden bg-stone-100">
                  <ResilientPhoto
                    src={getCourseImage(course.slug)}
                    alt={course.titleBn}
                    fallbackTitle={course.titleBn}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </Link>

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

                    <h2
                      className="mt-2.5 text-lg font-semibold leading-snug text-slate-900 sm:text-xl"
                      style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                    >
                      <Link
                        href={`/courses/${course.slug}`}
                        className="transition-colors hover:text-emerald-700"
                      >
                        {course.titleBn}
                      </Link>
                    </h2>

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
                      বিস্তারিত
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Quiet conversion banner for free access */}
        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-xl border border-slate-200/80 bg-[#F0F5F2] p-6 sm:p-8 md:flex-row md:items-center">
          <div>
            <h2
              className="text-xl font-semibold text-slate-900"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              আর্থিকভাবে অসচ্ছল শিক্ষার্থীদের জন্য বিনামূল্যে শিক্ষা
            </h2>
            <p className="mt-1.5 max-w-[58ch] text-sm leading-relaxed text-slate-600">
              এতিম, দরিদ্র ও প্রতিবন্ধী শিক্ষার্থীরা আবেদন করে অনুমোদন সাপেক্ষে সম্পূর্ণ বিনামূল্যে
              সব কোর্সে পূর্ণ অ্যাক্সেস পেতে পারেন।
            </p>
          </div>
          <Link
            href="/free-access"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition-colors hover:border-emerald-700 hover:text-emerald-700"
          >
            আবেদন করুন
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  )
}
