import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, BookOpen, Check, ChevronLeft } from 'lucide-react'
import PublicHeader from '@/components/shared/PublicHeader'
import ResilientPhoto from '@/components/shared/ResilientPhoto'
import SiteFooter from '@/components/shared/SiteFooter'
import CourseCurriculum from '@/components/marketing/CourseCurriculum'
import {
  getAllCourseSlugs,
  getCourseBySlug,
  getCourseImage,
  getRelatedCourses,
} from '@/lib/courses-catalog'

export function generateStaticParams() {
  return getAllCourseSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const course = getCourseBySlug(slug)
  if (!course) return { title: 'কোর্স | অনন্য' }
  return {
    title: `${course.titleBn} | অনন্য`,
    description: course.summary,
  }
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const course = getCourseBySlug(slug)
  if (!course) notFound()

  const related = getRelatedCourses(slug)
  const totalCatalogLessons = course.chapters.reduce((n, ch) => n + ch.lessons.length, 0)
  const photo = getCourseImage(course.slug)

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-slate-900">
      <PublicHeader />

      <main>
        {/* Top Course Overview Band */}
        <section className="border-b border-slate-200/80 bg-white">
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
            <Link
              href="/courses"
              className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-slate-600 transition-colors hover:text-emerald-700"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              সব কোর্স
            </Link>

            <div className="mt-6 grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="text-xs font-medium text-slate-500">
                  <span>{course.badge}</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300">
                    ·
                  </span>
                  <span className="tabular-nums">{course.lessonsCount}টি পাঠ</span>
                  <span aria-hidden="true" className="mx-2 text-slate-300">
                    ·
                  </span>
                  <span className="tabular-nums">{course.enrolled} শিক্ষার্থী</span>
                </p>

                <h1
                  className="mt-3 text-balance font-semibold leading-tight tracking-tight text-slate-900"
                  style={{
                    fontFamily: '"Noto Serif Bengali", Georgia, serif',
                    fontSize: 'clamp(1.875rem, 3.4vw, 2.75rem)',
                  }}
                >
                  {course.titleBn}
                </h1>

                <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-slate-600">
                  {course.summary}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <a
                    href="/register"
                    className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                  >
                    কোর্সটি শুরু করুন
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="/login"
                    className="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-semibold text-slate-700 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-emerald-700 hover:decoration-emerald-700"
                  >
                    ইতোমধ্যে অ্যাকাউন্ট আছে? লগইন
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="h-full overflow-hidden rounded-xl border border-slate-200/80 bg-stone-100">
                  <ResilientPhoto
                    src={photo}
                    alt={course.titleBn}
                    fallbackTitle={course.titleBn}
                    className="aspect-[4/3] h-full w-full object-cover object-center lg:aspect-auto"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Details & Curriculum Body */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[1fr_320px] lg:gap-10">
            <div className="space-y-8">
              <article className="rounded-xl border border-slate-200/90 bg-white p-6 sm:p-8">
                <h2
                  className="text-xl font-semibold text-slate-900 sm:text-2xl"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  কোর্সের বিবরণ
                </h2>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {course.description.map((paragraph) => (
                    <p key={paragraph.slice(0, 28)}>{paragraph}</p>
                  ))}
                </div>

                <div className="mt-8 border-t border-slate-200/80 pt-6">
                  <h3
                    className="text-lg font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    এই কোর্সে যা যা থাকছে
                  </h3>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {course.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>

              <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 bg-[#F4F7F5] px-5 py-4">
                  <h2
                    className="flex items-center gap-2 text-lg font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    <BookOpen className="h-4.5 w-4.5 text-emerald-700" aria-hidden="true" />
                    পাঠ্যক্রম
                  </h2>
                  <span className="text-xs font-medium text-slate-600 tabular-nums">
                    নমুনা পাঠ: {totalCatalogLessons}টি
                  </span>
                </div>
                <CourseCurriculum chapters={course.chapters} />
              </section>
            </div>

            <aside className="space-y-6">
              <div className="rounded-xl border border-slate-200/90 bg-white p-6">
                <h2
                  className="text-base font-semibold text-slate-900"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  কোর্সের তথ্য
                </h2>
                <dl className="mt-4 divide-y divide-slate-100 text-sm">
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-slate-500">ধরন</dt>
                    <dd className="text-right font-medium text-slate-900">{course.type}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-slate-500">মোট পাঠ</dt>
                    <dd className="font-semibold text-slate-900 tabular-nums">
                      {course.lessonsCount}টি
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-slate-500">শিক্ষার্থী</dt>
                    <dd className="font-semibold text-slate-900 tabular-nums">
                      {course.enrolled}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-slate-500">ভাষা</dt>
                    <dd className="font-medium text-slate-900">{course.language}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-2.5">
                    <dt className="text-slate-500">সার্টিফিকেট</dt>
                    <dd className="font-medium text-slate-900">
                      {course.certificate ? 'উপলব্ধ' : 'নেই'}
                    </dd>
                  </div>
                </dl>

                <a
                  href="/register"
                  className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                >
                  এখনই শুরু করুন
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  href="/free-access"
                  className="mt-3 block text-center text-xs font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-emerald-700"
                >
                  অসচ্ছল? বিনামূল্যে অ্যাক্সেসের আবেদন করুন
                </Link>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white p-6">
                <h2
                  className="text-base font-semibold text-slate-900"
                  style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                >
                  কার জন্য উপযোগী
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                  {course.prerequisites.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {related.length > 0 && (
                <div className="rounded-xl border border-slate-200/90 bg-white p-6">
                  <h2
                    className="text-base font-semibold text-slate-900"
                    style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
                  >
                    সংশ্লিষ্ট কোর্সসমূহ
                  </h2>
                  <ul className="mt-4 divide-y divide-slate-100">
                    {related.map((item) => (
                      <li key={item.slug} className="py-3 first:pt-0 last:pb-0">
                        <Link
                          href={`/courses/${item.slug}`}
                          className="group flex items-center gap-3"
                        >
                          <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-stone-100">
                            <ResilientPhoto
                              src={getCourseImage(item.slug)}
                              alt={item.titleBn}
                              fallbackTitle={item.shortTitle}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 transition-colors group-hover:text-emerald-700">
                              {item.titleBn}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                              {item.badge} · {item.lessonsCount}টি পাঠ
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
