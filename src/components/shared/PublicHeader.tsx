'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'

type PublicHeaderProps = {
  /** Use anchor links (#path) when already on home page for smooth scrolling */
  isHome?: boolean
}

/**
 * Shared public top bar — strict 3-zone contract matching the editorial home design.
 */
export default function PublicHeader({ isHome = false }: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const navItems = [
    { href: isHome ? '#courses' : '/courses', label: 'কোর্সসমূহ', isAnchor: isHome },
    { href: isHome ? '#path' : '/#path', label: 'শেখার পথ', isAnchor: true },
    { href: isHome ? '#features' : '/#features', label: 'কেন অনন্য', isAnchor: true },
    { href: '/lab', label: 'ল্যাব', isAnchor: false },
    { href: '/contact', label: 'যোগাযোগ', isAnchor: false },
    { href: '/login', label: 'লগইন', isAnchor: false, hard: true },
  ]

  return (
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
          {navItems.map((item) =>
            item.hard || item.isAnchor ? (
              <a
                key={item.label}
                href={item.href}
                className="shrink-0 whitespace-nowrap transition-colors hover:text-emerald-700 hover:underline hover:underline-offset-4"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className="shrink-0 whitespace-nowrap transition-colors hover:text-emerald-700 hover:underline hover:underline-offset-4"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="/register"
            className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            শুরু করুন
          </a>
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
            {navItems.map((item) =>
              item.hard || item.isAnchor ? (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-50"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-3 hover:bg-slate-50"
                >
                  {item.label}
                </Link>
              ),
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
