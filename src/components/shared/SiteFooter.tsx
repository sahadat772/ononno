import Link from 'next/link'

/**
 * Public site footer (home, courses, contact, free-access) — light emerald editorial theme.
 */
export default function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="relative z-10 border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/logo-icon.png"
                alt="অনন্য"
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
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600">
              বাংলাদেশের শিক্ষার্থীদের জন্য রিভিউড NCTB পাঠ্যক্রম, কুইজ ও নৈতিক শিক্ষার নিরাপদ
              বাংলা প্ল্যাটফর্ম।
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">প্ল্যাটফর্ম</p>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/courses" className="transition-colors hover:text-emerald-700">
                  সব কোর্স
                </Link>
              </li>
              <li>
                <Link href="/lab" className="transition-colors hover:text-emerald-700">
                  এআই ও ৩ডি ল্যাব
                </Link>
              </li>
              <li>
                <Link href="/practice-test" className="transition-colors hover:text-emerald-700">
                  প্র্যাকটিস টেস্ট
                </Link>
              </li>
              <li>
                <Link href="/voice-tutor" className="transition-colors hover:text-emerald-700">
                  লাইভ ভয়েস শিক্ষক
                </Link>
              </li>
              <li>
                <Link href="/live-translate" className="transition-colors hover:text-emerald-700">
                  লাইভ স্পিচ অনুবাদক
                </Link>
              </li>
              <li>
                <Link href="/doc-analyzer" className="transition-colors hover:text-emerald-700">
                  ডকুমেন্ট বিশ্লেষক
                </Link>
              </li>
              <li>
                <Link href="/smart-search" className="transition-colors hover:text-emerald-700">
                  স্মার্ট সার্চ ও ম্যাচ
                </Link>
              </li>
              <li>
                <Link href="/lab-3d" className="transition-colors hover:text-emerald-700">
                  ৩ডি বিজ্ঞান ল্যাব
                </Link>
              </li>
              <li>
                <Link href="/#path" className="transition-colors hover:text-emerald-700">
                  শেখার পথ
                </Link>
              </li>
              <li>
                <a href="/register" className="transition-colors hover:text-emerald-700">
                  রেজিস্ট্রেশন
                </a>
              </li>
              <li>
                <a href="/login" className="transition-colors hover:text-emerald-700">
                  লগইন
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">সহায়তা</p>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/contact" className="transition-colors hover:text-emerald-700">
                  যোগাযোগ
                </Link>
              </li>
              <li>
                <Link href="/free-access" className="transition-colors hover:text-emerald-700">
                  বিনামূল্যে অ্যাক্সেসের আবেদন
                </Link>
              </li>
              <li>
                <span className="text-slate-500">সাপোর্ট: সকাল ৯টা – রাত ১০টা</span>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">ব্যবহারকারী</p>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>শিক্ষার্থী প্যানেল</li>
              <li>অভিভাবক প্যানেল</li>
              <li>শিক্ষক প্যানেল</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 pt-6 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-slate-500">
            © {year} অনন্য · ঢাকা, বাংলাদেশ
          </p>
          <p className="text-xs text-slate-500">
            NCTB পাঠ্যক্রম · কুইজ · অগ্রগতি ট্র্যাকিং
          </p>
        </div>
      </div>
    </footer>
  )
}
