'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, BookOpen, ChevronDown, Mic, ShieldCheck } from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import ResilientPhoto from '@/components/shared/ResilientPhoto'
import SiteFooter from '@/components/shared/SiteFooter'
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

const HERO_HEADING_TEXTS = ['স্কুল যাবে ঘরে']
const COURSES_HEADING_TEXTS = ['জনপ্রিয় কোর্স ও শ্রেণিভিত্তিক পাঠ']
const PATH_HEADING_TEXTS = ['কীভাবে ধাপে ধাপে শেখা হয়']
const FEATURES_HEADING_TEXTS = ['একাডেমিক ও নৈতিক শিক্ষার সমন্বয়']
const TESTIMONIALS_HEADING_TEXTS = ['অভিভাবক ও শিক্ষকদের অভিজ্ঞতা']
const CTA_HEADING_TEXTS = ['আজই শুরু করুন প্রথম পাঠ']

const HERO_EASE = [0.16, 1, 0.3, 1] as const

const HERO_BADGES = [
  {
    id: 'lessons',
    icon: BookOpen,
    title: '১০০+ রিভিউড পাঠ',
    subtitle: 'NCTB ১ম–১২শ শ্রেণি',
    desktopPos: 'left-6 top-10 xl:left-12 xl:top-14',
    floatOffset: -8,
    duration: 5.2,
    delay: 0.45,
  },
  {
    id: 'voice',
    icon: Mic,
    title: 'বাংলা ভয়েস সহায়তা',
    subtitle: 'উচ্চারণ ও কুইজ চর্চা',
    desktopPos: 'bottom-12 left-8 xl:left-14 xl:bottom-16',
    floatOffset: 7,
    duration: 5.8,
    delay: 0.6,
  },
  {
    id: 'parents',
    icon: ShieldCheck,
    title: 'অভিভাবক প্যানেল',
    subtitle: 'দৈনিক অগ্রগতি রিপোর্ট',
    desktopPos: 'bottom-14 right-6 xl:right-12 xl:bottom-16',
    floatOffset: -7,
    duration: 5.5,
    delay: 0.72,
  },
] as const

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

export default function Home() {
  const [activeFilter, setActiveFilter] = useState<TrackFilter>('all')
  const prefersReducedMotion = useReducedMotion()

  const filteredCourses = COURSES.filter(
    (course) => activeFilter === 'all' || getCourseTrack(course.slug) === activeFilter,
  )

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      <PublicHeader isHome />

      <main>
        {/* Hero Section — Full-bleed cover banner with Framer Motion entrance & floating badges */}
        <section className="relative overflow-hidden bg-emerald-950">
          <div className="relative flex min-h-[490px] items-center justify-center sm:min-h-[560px] lg:min-h-[620px]">
            <motion.div
              aria-hidden="true"
              className="absolute inset-0"
              initial={prefersReducedMotion ? false : { scale: 1.06, opacity: 0.85 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.1, ease: HERO_EASE }}
            >
              <ResilientPhoto
                src="/images/hero-cover-child.jpg"
                alt="আনন্দিত ছোট্ট শিশু রঙ মেখে উপরের দিকে তাকিয়ে হাসছে"
                fallbackTitle="স্কুল যাবে ঘরে"
                className="h-full w-full object-cover object-[center_26%]"
              />
            </motion.div>

            {/* Measured dark emerald-slate scrim for crisp white text contrast */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/50 to-emerald-950/82"
            />

            {/* Floating highlight badges (desktop edges — clear of the child's face & headline) */}
            <div className="pointer-events-none absolute inset-0 z-10 mx-auto hidden max-w-6xl lg:block">
              {HERO_BADGES.map((badge) => {
                const Icon = badge.icon
                return (
                  <motion.div
                    key={badge.id}
                    className={`pointer-events-auto absolute ${badge.desktopPos}`}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.6, delay: badge.delay, ease: HERO_EASE }}
                  >
                    <motion.div
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { y: [0, badge.floatOffset, 0] }
                      }
                      transition={
                        prefersReducedMotion
                          ? undefined
                          : {
                              duration: badge.duration,
                              repeat: Infinity,
                              repeatType: 'mirror',
                              ease: 'easeInOut',
                            }
                      }
                      whileHover={prefersReducedMotion ? undefined : { y: -3, scale: 1.02 }}
                      className="flex items-center gap-3 rounded-xl border border-white/60 bg-white/92 px-4 py-3 text-left text-slate-900 shadow-[0_14px_34px_-12px_rgba(2,6,23,0.45)] backdrop-blur-md"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <div className="leading-tight">
                        <p className="whitespace-nowrap text-sm font-semibold text-slate-900">
                          {badge.title}
                        </p>
                        <p className="mt-0.5 whitespace-nowrap text-xs text-slate-600">
                          {badge.subtitle}
                        </p>
                      </div>
                    </motion.div>
                  </motion.div>
                )
              })}
            </div>

            <div className="relative z-10 mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: HERO_EASE }}
                className="text-xs font-medium tracking-wide text-emerald-100/90 sm:text-sm"
              >
                <span>NCTB পাঠ্যক্রম</span>
                <span aria-hidden="true" className="mx-2 text-emerald-200/50">
                  ·
                </span>
                <span>ইসলামিক শিক্ষা</span>
                <span aria-hidden="true" className="mx-2 text-emerald-200/50">
                  ·
                </span>
                <span>বাংলাদেশ</span>
              </motion.p>

              <motion.h1
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.16, ease: HERO_EASE }}
                className="mx-auto mt-4 text-balance font-semibold leading-[1.15] tracking-tight text-white drop-shadow-sm"
                style={{
                  fontFamily: '"Noto Serif Bengali", Georgia, serif',
                  fontSize: 'clamp(2.5rem, 5.5vw, 4.25rem)',
                }}
              >
                <TypewriterText
                  texts={HERO_HEADING_TEXTS}
                  mode="once"
                  speed={58}
                  delay={240}
                  cursorClassName="bg-emerald-300"
                />
              </motion.h1>

              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.28, ease: HERO_EASE }}
                className="mx-auto mt-4 max-w-[54ch] text-base leading-relaxed text-white/90 sm:text-lg"
              >
                নার্সারি থেকে দ্বাদশ শ্রেণি পর্যন্ত রিভিউড NCTB পাঠ, কুইজ, বাংলা ভয়েস সহায়তা ও
                ইসলামিক শিক্ষা — এক নিরাপদ বাংলা প্ল্যাটফর্মে।
              </motion.p>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.38, ease: HERO_EASE }}
                className="mt-8 flex flex-wrap items-center justify-center gap-4"
              >
                <AuthAnchor
                  href="/register"
                  className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500 active:translate-y-0"
                >
                  বিনামূল্যে শুরু করুন
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </AuthAnchor>
                <AuthAnchor
                  href="/login"
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border border-white/60 bg-slate-950/35 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white/15 active:translate-y-0"
                >
                  লগইন করুন
                </AuthAnchor>
              </motion.div>

              {/* Compact badge strip for mobile & tablet viewports */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.5, ease: HERO_EASE }}
                className="mt-8 flex flex-wrap items-center justify-center gap-2.5 lg:hidden"
              >
                {HERO_BADGES.map((badge) => {
                  const Icon = badge.icon
                  return (
                    <div
                      key={badge.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/45 bg-slate-950/40 px-3 py-2 text-xs font-medium text-white backdrop-blur-md"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                      <span className="whitespace-nowrap">{badge.title}</span>
                    </div>
                  )
                })}
              </motion.div>
            </div>

            {/* Subtle scroll cue */}
            <motion.a
              href="#courses"
              aria-label="কোর্সগুলো দেখতে নিচে স্ক্রল করুন"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.85, ease: HERO_EASE }}
              className="absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 items-center justify-center rounded-full p-2 text-white/75 transition-colors hover:text-white sm:flex"
            >
              <motion.span
                animate={prefersReducedMotion ? undefined : { y: [0, 5, 0] }}
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { duration: 1.9, repeat: Infinity, ease: 'easeInOut' }
                }
              >
                <ChevronDown className="h-5 w-5" aria-hidden="true" />
              </motion.span>
            </motion.a>
          </div>

          {/* Key metrics strip — full-width row below hero cover */}
          <div className="border-b border-slate-200/80 bg-white">
            <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-8 gap-y-6 px-4 py-8 sm:grid-cols-4 sm:px-6 lg:px-8">
              {KEY_METRICS.map((metric, idx) => (
                <motion.div
                  key={metric.label}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: HERO_EASE }}
                >
                  <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-[1.75rem]">
                    {metric.value}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{metric.label}</p>
                </motion.div>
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
                <TypewriterText
                  texts={COURSES_HEADING_TEXTS}
                  mode="once"
                  startOnView
                  speed={38}
                />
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
              const photo = getCourseImage(course.slug)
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

          <div className="mt-6 flex justify-end">
            <Link
              href="/courses"
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald-700 underline decoration-emerald-700/30 underline-offset-4 transition-colors hover:text-emerald-800 hover:decoration-emerald-800"
            >
              সব কোর্স খুঁজুন
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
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
                  <TypewriterText
                    texts={PATH_HEADING_TEXTS}
                    mode="once"
                    startOnView
                    speed={38}
                  />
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
              <TypewriterText
                texts={FEATURES_HEADING_TEXTS}
                mode="once"
                startOnView
                speed={38}
              />
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              শুধু পরীক্ষার প্রস্তুতি নয়—শিশুদের নৈতিক গঠন, শুদ্ধ উচ্চারণ ও সবার জন্য সমান শিক্ষার
              সুযোগই অনন্য-এর মূল লক্ষ্য।
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Pillar 1: Islamic Education */}
            <motion.article
              {...reveal}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-colors hover:border-emerald-600/40"
            >
              <div className="aspect-[16/10] overflow-hidden bg-stone-100">
                <ResilientPhoto
                  src="/images/course-islamic-study.jpg"
                  alt="কাঠের রেহালে খোলা কুরআন ও শান্ত সকালের আলো"
                  fallbackTitle="ইসলামিক শিক্ষা মডিউল"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    কুরআন তাফসীর · তাজউইদ · হাদিস ও দুআ
                  </p>
                  <h3
                    className="mt-2 text-xl font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    ইসলামিক শিক্ষা ও দৈনন্দিন আমল
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    কুরআন ও সহীহ হাদিসের আলোকে সহজ বাংলায় ব্যাখ্যা, আরবি হরফের উচ্চারণ অনুশীলন,
                    দুআ সংগ্রহ ও সাপ্তাহিক অধ্যয়ন মূল্যায়ন।
                  </p>
                </div>
                <div className="mt-5">
                  <AuthAnchor
                    href="/register"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    ইসলামিক শিক্ষা শুরু করুন
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </AuthAnchor>
                </div>
              </div>
            </motion.article>

            {/* Pillar 2: Free Access */}
            <motion.article
              {...reveal}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-colors hover:border-emerald-600/40"
            >
              <div className="aspect-[16/10] overflow-hidden bg-stone-100">
                <ResilientPhoto
                  src="/images/pillar-free-access.jpg"
                  alt="স্কুল ব্যাগ, নতুন খাতা ও পেন্সিলের সেট সবুজ বারান্দায় সাজানো"
                  fallbackTitle="সবার জন্য বিনামূল্যে শিক্ষা"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    এতিম · দরিদ্র · প্রতিবন্ধী শিক্ষার্থী
                  </p>
                  <h3
                    className="mt-2 text-xl font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    সবার জন্য বিনামূল্যে অ্যাক্সেসের সুযোগ
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    এতিম, দরিদ্র ও প্রতিবন্ধী শিক্ষার্থীরা আবেদন করে অনুমোদন সাপেক্ষে সম্পূর্ণ
                    বিনামূল্যে এক বছরের পূর্ণ অ্যাক্সেস পেতে পারেন।
                  </p>
                </div>
                <div className="mt-5">
                  <Link
                    href="/free-access"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    ফ্রি অ্যাক্সেসের জন্য আবেদন করুন
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.article>

            {/* Pillar 3: AI Study Planner */}
            <motion.article
              {...reveal}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-colors hover:border-emerald-600/40"
            >
              <div className="aspect-[16/10] overflow-hidden bg-stone-100">
                <ResilientPhoto
                  src="/images/pillar-ai-plan.jpg"
                  alt="টেবিলে খোলা স্টাডি প্ল্যানার খাতা, কলম ও ট্যাবলেট"
                  fallbackTitle="AI ব্যক্তিগত পাঠ পরিকল্পনা"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    দুর্বলতা নির্ণয় · দৈনিক পরিকল্পনা
                  </p>
                  <h3
                    className="mt-2 text-xl font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    AI সহায়তায় ব্যক্তিগত পাঠ পরিকল্পনা
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    কুইজের ফলাফল বিশ্লেষণ করে কোন অধ্যায়ে বেশি চর্চা দরকার তা চিহ্নিত করে এবং
                    শিক্ষার্থীর শ্রেণি অনুযায়ী সহজ বাংলায় সহায়তা দেয়।
                  </p>
                </div>
                <div className="mt-5">
                  <AuthAnchor
                    href="/register"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    পরিকল্পনা শুরু করুন
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </AuthAnchor>
                </div>
              </div>
            </motion.article>

            {/* Pillar 4: Role Dashboards */}
            <motion.article
              {...reveal}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-colors hover:border-emerald-600/40"
            >
              <div className="aspect-[16/10] overflow-hidden bg-stone-100">
                <ResilientPhoto
                  src="/images/pillar-dashboards.jpg"
                  alt="অভিভাবক ও শিক্ষক একসাথে শিক্ষার্থীর খাতা ও ট্যাবলেট দেখছেন"
                  fallbackTitle="অভিভাবক ও শিক্ষক ড্যাশবোর্ড"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    শিক্ষার্থী · অভিভাবক · শিক্ষক
                  </p>
                  <h3
                    className="mt-2 text-xl font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    শিক্ষার্থী, অভিভাবক ও শিক্ষকের আলাদা প্যানেল
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    অভিভাবকরা সন্তানের অগ্রগতি ও সাপ্তাহিক সারাংশ দেখতে পারেন এবং শিক্ষকরা সহজেই
                    শিক্ষার্থীদের সেশন ও দুর্বলতা পর্যবেক্ষণ করতে পারেন।
                  </p>
                </div>
                <div className="mt-5">
                  <AuthAnchor
                    href="/login"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    ড্যাশবোর্ডে লগইন করুন
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </AuthAnchor>
                </div>
              </div>
            </motion.article>
          </div>
        </section>

        {/* Testimonials Section — attributable voices without left-border clichés */}
        <section id="testimonials" className="border-t border-slate-200/80 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2
              className="text-balance text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              <TypewriterText
                texts={TESTIMONIALS_HEADING_TEXTS}
                mode="once"
                startOnView
                speed={38}
              />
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
                <TypewriterText
                  texts={CTA_HEADING_TEXTS}
                  mode="once"
                  startOnView
                  speed={42}
                />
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
