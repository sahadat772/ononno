import Link from 'next/link'
import { Check } from 'lucide-react'
import ResilientPhoto from '@/components/shared/ResilientPhoto'

type Variant = 'login' | 'register'

const REGISTER_POINTS = [
  'নার্সারি থেকে দ্বাদশ শ্রেণি পর্যন্ত রিভিউড NCTB পাঠ',
  'অধ্যায়ভিত্তিক কুইজ ও বাংলা ভয়েস অনুশীলন',
  'অভিভাবক ও শিক্ষকের জন্য আলাদা অগ্রগতি রিপোর্ট',
  'ইসলামিক শিক্ষা ও নৈতিক চর্চার আলাদা মডিউল',
]

/**
 * Editorial photo-backed side panel for login and registration screens.
 */
export default function AuthAdventurePanel({ variant }: { variant: Variant }) {
  const isLogin = variant === 'login'

  return (
    <div className="relative flex h-full min-h-dvh w-full flex-col justify-between overflow-hidden bg-emerald-950 p-10 text-white">
      <ResilientPhoto
        src={isLogin ? '/images/hero-home-learning.jpg' : '/images/family-learning-moment.jpg'}
        alt={
          isLogin
            ? 'বাংলাদেশি শিক্ষার্থী আলোময় পড়ার টেবিলে বই নিয়ে পড়াশোনা করছে'
            : 'অভিভাবক ও সন্তান বাসায় একসাথে বই নিয়ে শিখছেন'
        }
        fallbackTitle="অনন্য বাংলা শিক্ষা"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Measured contrast scrim for accessible white typography */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-emerald-950/92 via-emerald-950/72 to-emerald-950/55"
      />

      <div className="relative z-10">
        <Link href="/" className="inline-flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/logo-icon.png"
            alt="অনন্য"
            width={36}
            height={36}
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-lg object-cover"
          />
          <span
            className="text-xl font-bold tracking-tight text-white"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            অনন্য
          </span>
        </Link>
      </div>

      <div className="relative z-10 my-auto max-w-md py-12">
        {isLogin ? (
          <>
            <p className="text-xs font-medium tracking-wide text-emerald-200">
              NCTB পাঠ্যক্রম · ইসলামিক শিক্ষা · বাংলাদেশ
            </p>
            <h2
              className="mt-3 text-balance text-3xl font-semibold leading-snug text-white xl:text-[2.25rem]"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              প্রতিদিনের পড়াশোনা এখন আরও গুছানো ও শান্ত
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-emerald-50/90 sm:text-base">
              আপনার ড্যাশবোর্ডে প্রবেশ করে অধ্যায়ভিত্তিক পাঠ, কুইজ ও অগ্রগতির সারাংশ দেখুন।
            </p>
          </>
        ) : (
          <>
            <p className="text-xs font-medium tracking-wide text-emerald-200">
              নিরাপদ ও রিভিউড বাংলা শিক্ষা
            </p>
            <h2
              className="mt-3 text-balance text-3xl font-semibold leading-snug text-white xl:text-[2.25rem]"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              শুরু করুন আপনার শ্রেণিভিত্তিক শেখার যাত্রা
            </h2>
            <ul className="mt-6 space-y-3 border-t border-white/20 pt-6">
              {REGISTER_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-emerald-50/95">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="relative z-10 border-t border-white/20 pt-5 text-xs text-emerald-100/85">
        নার্সারি থেকে দ্বাদশ শ্রেণি · শিক্ষার্থী, অভিভাবক ও শিক্ষক প্যানেল
      </div>
    </div>
  )
}
