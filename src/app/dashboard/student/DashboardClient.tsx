'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import Image from 'next/image'
import LogoutButton from '@/components/shared/LogoutButton'
import NurseryDashboard from './levels/NurseryDashboard'
import GeneralDashboard from './levels/GeneralDashboard'
import PushPermission from '@/components/notification/PushPermission'
import PWAInstallBanner from '@/components/notification/PWAInstallBanner'
import CompleteProfileBanner from '@/components/shared/CompleteProfileBanner'
import SoftLaunchBanner from '@/components/student/SoftLaunchBanner'
import ContinueLearningCard from '@/components/student/ContinueLearningCard'
import ProgressTrackingCard from '@/components/student/ProgressTrackingCard'
import DailyPathCard from '@/components/student/DailyPathCard'
import ReportCardCard from '@/components/student/ReportCardCard'
import WeakAreaCard from '@/components/student/WeakAreaCard'

interface Props {
  profile: Record<string, string> | null
  studentProfile: Record<string, string> | null
}

const CLASS_BN: Record<string, string> = {
  nursery: 'নার্সারি',
  kg: 'কেজি',
  class_1: 'প্রথম শ্রেণী',
  class_2: 'দ্বিতীয় শ্রেণী',
  class_3: 'তৃতীয় শ্রেণী',
  class_4: 'চতুর্থ শ্রেণী',
  class_5: 'পঞ্চম শ্রেণী',
  class_6: 'ষষ্ঠ শ্রেণী',
  class_7: 'সপ্তম শ্রেণী',
  class_8: 'অষ্টম শ্রেণী',
  class_9: 'নবম শ্রেণী',
  class_10: 'দশম শ্রেণী',
  class_11: 'একাদশ শ্রেণী',
  class_12: 'দ্বাদশ শ্রেণী',
  university: 'বিশ্ববিদ্যালয়',
  masters: 'মাস্টার্স',
  general: 'সাধারণ',
}

export default function DashboardClient({ profile, studentProfile }: Props) {
  const classLevel = studentProfile?.class_level || 'general'
  const isNurseryLevel = ['nursery', 'kg', 'class_1', 'class_2'].includes(classLevel)
  const classLabel = CLASS_BN[classLevel] || classLevel.replace(/_/g, ' ')
  const [announcements, setAnnouncements] = useState<
    { id: string; title: string; message: string }[]
  >([])

  useEffect(() => {
    fetch('/api/announcements')
      .then((r) => r.json())
      .then((d) => setAnnouncements(d.announcements || []))
      .catch(() => {})
  }, [])

  const firstName = profile?.full_name?.split(' ')[0] || 'বন্ধু'
  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'শুভ সকাল' : hour < 17 ? 'শুভ অপরাহ্ন' : 'শুভ সন্ধ্যা'

  return (
    <main className="relative min-h-dvh text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(139,92,246,0.18),transparent)]" />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_bottom_right,rgba(249,115,22,0.06),transparent_50%)]" />

      <nav
        className="fixed inset-x-0 top-0 z-50 border-b border-white/8 bg-[#0a0a1a]/85 backdrop-blur-2xl"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
          <Link href="/dashboard/student" className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/icons/logo-icon.png"
              alt="অনন্য"
              width={34}
              height={34}
              className="rounded-xl shadow-lg shadow-violet-500/20 sm:h-9 sm:w-9"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-black leading-tight tracking-tight">অনন্য</p>
              <p className="hidden text-[10px] font-semibold text-violet-300/80 sm:block">
                Student Hub
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/dashboard/student/academic"
              className="hidden rounded-xl border border-violet-500/25 bg-violet-600/15 px-2.5 py-1.5 text-xs font-bold text-violet-200 transition hover:bg-violet-600/25 sm:inline-flex"
            >
              📚 পড়া
            </Link>
            <Link
              href="/dashboard/student/islamic"
              className="hidden rounded-xl border border-emerald-500/25 bg-emerald-600/10 px-2.5 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-600/20 md:inline-flex"
            >
              🕌 ইসলামিক
            </Link>
            <Link
              href="/dashboard/student/profile"
              className="size-8 shrink-0 overflow-hidden rounded-full border-2 border-violet-500/40 shadow-md shadow-violet-500/15 ring-2 ring-violet-500/10"
            >
              {profile?.avatar_url ? (
                <Image
                  src={profile.avatar_url}
                  alt="Profile"
                  width={32}
                  height={32}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-gradient-to-br from-violet-500 to-fuchsia-600 text-xs font-bold">
                  {profile?.full_name?.charAt(0) || '?'}
                </div>
              )}
            </Link>
            <LogoutButton />
          </div>
        </div>
      </nav>

      <div className="relative z-10 mx-auto max-w-6xl px-3 pt-[calc(3.5rem+env(safe-area-inset-top)+0.75rem)] sm:px-4 md:pt-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mb-5 overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-500/20 via-[#12122a]/95 to-fuchsia-600/10 p-4 shadow-[0_0_48px_-16px_rgba(139,92,246,0.4)] sm:mb-6 sm:p-6"
        >
          <div className="pointer-events-none absolute -right-8 -top-10 size-36 rounded-full bg-fuchsia-500/20 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-medium text-slate-400 sm:text-sm">
              {greeting} ·{' '}
              {new Date().toLocaleDateString('bn-BD', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <h1 className="mt-1.5 text-2xl font-black leading-snug tracking-tight sm:text-3xl md:text-[2rem]">
              আস-সালামু আলাইকুম,{' '}
              <span className="bg-gradient-to-r from-violet-200 via-fuchsia-200 to-rose-200 bg-clip-text text-transparent">
                {firstName}
              </span>
            </h1>
            <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
              Path → রিভিশন → streak — ছোট অভ্যাস, বড় ফল
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-violet-400/30 bg-violet-500/20 px-3 py-1.5 text-[11px] font-bold text-violet-100 sm:text-xs">
                🏫 {classLabel}
              </span>
              <Link
                href="/dashboard/student/learning-path"
                className="rounded-full border border-fuchsia-400/25 bg-fuchsia-500/15 px-3 py-1.5 text-[11px] font-bold text-fuchsia-100 transition hover:bg-fuchsia-500/25 sm:text-xs"
              >
                📅 Plan
              </Link>
              <Link
                href="/dashboard/student/performance"
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-300 transition hover:bg-white/10 sm:text-xs"
              >
                📈 অগ্রগতি
              </Link>
              <Link
                href="/dashboard/student/kids-zone"
                className="rounded-full border border-orange-400/25 bg-orange-500/15 px-3 py-1.5 text-[11px] font-bold text-orange-100 transition hover:bg-orange-500/25 sm:text-xs"
              >
                🎮 Kids Zone
              </Link>
              <Link
                href="/practice-test"
                className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-emerald-100 transition hover:bg-emerald-500/25 sm:text-xs"
              >
                ✅ প্র্যাকটিস টেস্ট
              </Link>
            </div>
          </div>
        </motion.div>

        <PWAInstallBanner />
        <CompleteProfileBanner
          profile={profile}
          studentExtra={studentProfile as { class_level?: string; gender?: string } | null}
          href="/dashboard/student/profile"
        />
        <PushPermission variant="student" showWhenGranted />
        <SoftLaunchBanner />

        {/* Core loop: Path → Report → Continue → Weak revision */}
        <DailyPathCard />
        <ReportCardCard />
        <ContinueLearningCard />
        <WeakAreaCard compact />
        <ProgressTrackingCard />

        {announcements.length > 0 && (
          <div className="mb-5 space-y-2">
            {announcements.map((ann) => (
              <motion.div
                key={ann.id}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-3 sm:px-4"
              >
                <span className="text-lg sm:text-xl">📢</span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-200">{ann.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{ann.message}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {isNurseryLevel ? (
          <NurseryDashboard profile={profile} studentProfile={studentProfile} />
        ) : (
          <GeneralDashboard profile={profile} studentProfile={studentProfile} />
        )}

        <p className="mt-10 pb-8 text-center text-[11px] text-slate-600">
          © {new Date().getFullYear()} অনন্য · Premium Student Hub
        </p>
      </div>
    </main>
  )
}
