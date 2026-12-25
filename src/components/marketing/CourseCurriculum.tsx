'use client'

import { useState } from 'react'
import { ChevronDown, Eye, Lock } from 'lucide-react'
import type { CourseChapter } from '@/lib/courses-catalog'

export default function CourseCurriculum({ chapters }: { chapters: CourseChapter[] }) {
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(chapters.map((c, i) => [c.id, i === 0])),
  )

  const expandAll = () => {
    setOpen(Object.fromEntries(chapters.map((c) => [c.id, true])))
  }
  const collapseAll = () => {
    setOpen(Object.fromEntries(chapters.map((c) => [c.id, false])))
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3">
        <p className="text-xs text-slate-500 tabular-nums">
          মোট {chapters.length}টি অধ্যায়
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="min-h-9 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-600/40 hover:text-emerald-700"
          >
            সব খুলুন
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="min-h-9 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            সব বন্ধ করুন
          </button>
        </div>
      </div>

      <ul className="divide-y divide-slate-200/80">
        {chapters.map((ch, chapterIdx) => {
          const isOpen = open[ch.id]
          return (
            <li key={ch.id}>
              <button
                type="button"
                onClick={() => setOpen((o) => ({ ...o, [ch.id]: !o[ch.id] }))}
                aria-expanded={isOpen}
                className="flex min-h-13 w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
              >
                <span className="flex min-w-0 items-baseline gap-2.5">
                  <span className="font-mono text-xs font-medium text-emerald-700 tabular-nums">
                    {String(chapterIdx + 1).padStart(2, '0')}.
                  </span>
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {ch.title}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500 tabular-nums">
                    · {ch.lessons.length}টি পাঠ
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-emerald-700' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <ul className="border-t border-slate-100 bg-[#F7F9F8]">
                  {ch.lessons.map((lesson, idx) => (
                    <li
                      key={lesson.id}
                      className="flex items-center justify-between gap-3 border-b border-slate-200/60 px-5 py-3 last:border-0"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 text-sm text-slate-700">
                        <span className="w-5 shrink-0 font-mono text-xs text-slate-400 tabular-nums">
                          {idx + 1}.
                        </span>
                        <span className="truncate">{lesson.title}</span>
                      </span>
                      {lesson.sample ? (
                        <a
                          href="/register"
                          className="inline-flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          নমুনা দেখুন
                        </a>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-slate-500">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          সদস্যদের জন্য
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
