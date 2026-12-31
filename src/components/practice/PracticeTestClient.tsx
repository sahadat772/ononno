'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import {
  LEVEL_META,
  PRACTICE_QUESTIONS,
  SUBJECT_META,
  filterPracticeQuestions,
  type PracticeLevel,
  type PracticeQuestion,
  type PracticeSubject,
} from '@/lib/practice-questions'

type HistoryEntry = {
  id: string
  date: string
  subjectLabel: string
  levelLabel: string
  correct: number
  total: number
  percent: number
}

const HISTORY_STORAGE_KEY = 'ononno_practice_history_v1'
const OPTION_LETTERS = ['ক', 'খ', 'গ', 'ঘ']

const EMPTY_HISTORY: HistoryEntry[] = []
const historyListeners = new Set<() => void>()
let cachedHistoryRaw: string | null = null
let cachedHistoryEntries: HistoryEntry[] = EMPTY_HISTORY

function readHistorySnapshot(): HistoryEntry[] {
  if (typeof window === 'undefined') return EMPTY_HISTORY
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY)
    if (raw === cachedHistoryRaw) return cachedHistoryEntries
    cachedHistoryRaw = raw
    if (!raw) {
      cachedHistoryEntries = EMPTY_HISTORY
      return cachedHistoryEntries
    }
    const parsed = JSON.parse(raw) as unknown
    cachedHistoryEntries = Array.isArray(parsed) ? (parsed.slice(0, 8) as HistoryEntry[]) : EMPTY_HISTORY
    return cachedHistoryEntries
  } catch {
    return EMPTY_HISTORY
  }
}

function getServerHistorySnapshot(): HistoryEntry[] {
  return EMPTY_HISTORY
}

function subscribeHistory(callback: () => void): () => void {
  historyListeners.add(callback)
  const onStorage = (e: StorageEvent) => {
    if (e.key === HISTORY_STORAGE_KEY) callback()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    historyListeners.delete(callback)
    window.removeEventListener('storage', onStorage)
  }
}

function saveHistory(entries: HistoryEntry[]) {
  try {
    const next = entries.slice(0, 8)
    const raw = JSON.stringify(next)
    window.localStorage.setItem(HISTORY_STORAGE_KEY, raw)
    cachedHistoryRaw = raw
    cachedHistoryEntries = next
    historyListeners.forEach((listener) => listener())
  } catch {
    /* ignore storage quota errors */
  }
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function PracticeTestClient() {
  const prefersReducedMotion = useReducedMotion()

  const [subject, setSubject] = useState<PracticeSubject | 'all'>('all')
  const [level, setLevel] = useState<PracticeLevel | 'all'>('all')
  const [questionCount, setQuestionCount] = useState(8)
  const [phase, setPhase] = useState<'setup' | 'running' | 'summary'>('setup')

  const [questions, setQuestions] = useState<PracticeQuestion[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [elapsedSec, setElapsedSec] = useState(0)
  const history = useSyncExternalStore(
    subscribeHistory,
    readHistorySnapshot,
    getServerHistorySnapshot,
  )

  useEffect(() => {
    if (phase !== 'running') return
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [phase])

  const availableCount = useMemo(() => {
    return PRACTICE_QUESTIONS.filter(
      (q) =>
        (subject === 'all' || q.subject === subject) &&
        (level === 'all' || q.level === level),
    ).length
  }, [subject, level])

  const currentQuestion = questions[currentIndex]
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined
  const isAnswered = selectedOption !== undefined

  const runningCorrectCount = useMemo(() => {
    return questions.reduce((acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0), 0)
  }, [questions, answers])

  const wrongQuestions = useMemo(() => {
    return questions.filter((q) => answers[q.id] !== q.correctIndex)
  }, [questions, answers])

  function startTest(customPool?: PracticeQuestion[]) {
    const selected = customPool ?? filterPracticeQuestions(subject, level, questionCount)
    if (selected.length === 0) return
    setQuestions(selected)
    setCurrentIndex(0)
    setAnswers({})
    setElapsedSec(0)
    setPhase('running')
  }

  function selectAnswer(optionIdx: number) {
    if (!currentQuestion || answers[currentQuestion.id] !== undefined) return
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIdx,
    }))
  }

  function goNext() {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1)
      return
    }
    const correct = questions.reduce(
      (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    )
    const percent = Math.round((correct / Math.max(1, questions.length)) * 100)
    const entry: HistoryEntry = {
      id: `${Date.now()}`,
      date: new Date().toLocaleDateString('bn-BD', {
        day: 'numeric',
        month: 'short',
      }),
      subjectLabel: SUBJECT_META[subject].label,
      levelLabel: LEVEL_META[level],
      correct,
      total: questions.length,
      percent,
    }
    const updated = [entry, ...history].slice(0, 8)
    saveHistory(updated)
    setPhase('summary')
  }

  // Keyboard shortcuts: 1-4 pick option, Enter advances
  useEffect(() => {
    if (phase !== 'running' || !currentQuestion) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (!isAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        selectAnswer(Number(e.key) - 1)
      } else if (isAnswered && e.key === 'Enter') {
        goNext()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (phase === 'setup') {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Config Panel */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-900">
                বিষয় নির্বাচন করুন
              </label>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {(Object.keys(SUBJECT_META) as Array<PracticeSubject | 'all'>).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSubject(key)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                      subject === key
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-200 bg-[#F7F9F8] text-slate-700 hover:border-emerald-300 hover:text-emerald-800'
                    }`}
                  >
                    {SUBJECT_META[key].short}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900">
                শ্রেণি স্তর
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                {(Object.keys(LEVEL_META) as Array<PracticeLevel | 'all'>).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLevel(key)}
                    className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                      level === key
                        ? 'border-emerald-700 bg-emerald-50 font-semibold text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {LEVEL_META[key]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900">
                প্রশ্নের সংখ্যা
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                {[5, 8, 12, 20].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuestionCount(num)}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                      questionCount === num
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {num} টি প্রশ্ন
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                নির্বাচিত ফিল্টারে {availableCount} টি প্রশ্ন পাওয়া গেছে
                {availableCount > 0 && questionCount > availableCount
                  ? ` (সবগুলো ${availableCount} টি দেওয়া হবে)`
                  : ''}
                ।
              </p>
            </div>

            <button
              type="button"
              disabled={availableCount === 0}
              onClick={() => startTest()}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              প্র্যাকটিস টেস্ট শুরু করুন
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Recent History */}
        <aside className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-4">
          <h2
            className="text-lg font-bold text-slate-900"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            সাম্প্রতিক ফলাফল
          </h2>
          {history.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              এখনও কোনো প্র্যাকটিস টেস্ট দেওয়া হয়নি। প্রথম টেস্ট শুরু করলে আপনার স্কোর ও অগ্রগতি এখানে সংরক্ষিত থাকবে।
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F7F9F8] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {item.subjectLabel}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.date} · {item.correct}/{item.total} সঠিক
                    </p>
                  </div>
                  <span className="ml-2 shrink-0 font-mono text-sm font-bold text-emerald-700">
                    {item.percent}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    )
  }

  if (phase === 'running' && currentQuestion) {
    const progressPct = Math.round(((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100)
    const isCorrect = selectedOption === currentQuestion.correctIndex

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Top live score bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 shadow-sm">
          <div className="flex items-center gap-4 text-sm font-semibold text-slate-700">
            <span>
              প্রশ্ন {currentIndex + 1} / {questions.length}
            </span>
            <span className="text-emerald-700">
              স্কোর: {runningCorrectCount}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatSeconds(elapsedSec)}
            </span>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="font-semibold text-slate-600 hover:text-rose-700"
            >
              বাতিল
            </button>
          </div>
        </div>

        {/* Progress track */}
        <div className="h-2 overflow-hidden rounded-full bg-slate-200/80">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${Math.max(5, progressPct)}%` }}
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.section
            key={currentQuestion.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
          >
            <p className="text-xs font-semibold text-emerald-700">
              {SUBJECT_META[currentQuestion.subject].label} · {LEVEL_META[currentQuestion.level]}
            </p>
            <h2
              className="mt-2 text-xl font-bold leading-snug text-slate-900 sm:text-2xl"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              {currentQuestion.question}
            </h2>

            <div className="mt-6 grid gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx
                const isAnswer = idx === currentQuestion.correctIndex
                let styleClass =
                  'border-slate-200 bg-[#F7F9F8] text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/60'

                if (isAnswered) {
                  if (isAnswer) {
                    styleClass = 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  } else if (isSelected && !isAnswer) {
                    styleClass = 'border-rose-500 bg-rose-50 text-rose-900'
                  } else {
                    styleClass = 'border-slate-200 bg-slate-50 text-slate-400'
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => selectAnswer(idx)}
                    className={`flex min-h-14 w-full items-center gap-3.5 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all sm:text-base ${styleClass}`}
                  >
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${
                        isAnswered && isAnswer
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : isAnswered && isSelected && !isAnswer
                            ? 'border-rose-500 bg-rose-500 text-white'
                            : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {isAnswered && isAnswer && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    )}
                    {isAnswered && isSelected && !isAnswer && (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Instant Feedback & Explanation */}
            {isAnswered && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-6 rounded-xl border p-4 sm:p-5 ${
                  isCorrect
                    ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                    : 'border-rose-200 bg-rose-50/80 text-rose-950'
                }`}
              >
                <p className="text-sm font-bold">
                  {isCorrect ? 'চমৎকার! আপনার উত্তর সঠিক।' : 'দুঃখিত, উত্তরটি সঠিক হয়নি।'}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed opacity-90">
                  <strong>ব্যাখ্যা:</strong> {currentQuestion.explanation}
                </p>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={goNext}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                  >
                    {currentIndex + 1 < questions.length ? 'পরবর্তী প্রশ্ন' : 'ফলাফল দেখুন'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </motion.section>
        </AnimatePresence>

        <p className="text-center text-xs text-slate-400">
          দ্রুত উত্তর দিতে কীবোর্ডের ১–৪ চাপুন এবং পরবর্তী প্রশ্নে যেতে Enter চাপুন।
        </p>
      </div>
    )
  }

  // Summary screen
  const percent = Math.round((runningCorrectCount / Math.max(1, questions.length)) * 100)
  const gradeMessage =
    percent >= 85
      ? 'দারুণ পারফরম্যান্স! আপনি বিষয়টিতে বেশ দক্ষ।'
      : percent >= 60
        ? 'ভালো চেষ্টা! ভুল প্রশ্নগুলোর ব্যাখ্যা একবার দেখে নিলে আরও ভালো করবেন।'
        : 'শুরুটা ভালো হয়েছে। নিচের ব্যাখ্যাগুলো পড়ে আবার অনুশীলন করুন।'

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-sm sm:p-10">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700">
          <Award className="h-7 w-7" />
        </div>
        <h2
          className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl"
          style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
        >
          {percent}% স্কোর ({runningCorrectCount}/{questions.length})
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
          {gradeMessage}
        </p>
        <p className="mt-2 text-xs font-medium text-slate-500">
          মোট সময়: {formatSeconds(elapsedSec)}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => startTest()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <RotateCcw className="h-4 w-4" />
            আবার পরীক্ষা দিন
          </button>
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => startTest(wrongQuestions)}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-5 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100"
            >
              শুধু ভুল প্রশ্নগুলো ({wrongQuestions.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            নতুন বিষয় বেছে নিন
          </button>
        </div>
      </section>

      {/* Full Answer Review */}
      <section className="space-y-3">
        <h3
          className="text-xl font-bold text-slate-900"
          style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
        >
          সব প্রশ্নের উত্তর ও ব্যাখ্যা
        </h3>
        {questions.map((q, idx) => {
          const picked = answers[q.id]
          const ok = picked === q.correctIndex
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-base font-bold text-slate-900">
                  {idx + 1}. {q.question}
                </p>
                {ok ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <span className={ok ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                  আপনার উত্তর: {picked !== undefined ? q.options[picked] : 'উত্তর দেননি'}
                </span>
                {!ok && (
                  <span className="font-semibold text-emerald-700">
                    সঠিক উত্তর: {q.options[q.correctIndex]}
                  </span>
                )}
              </div>
              <p className="mt-2 rounded-lg bg-[#F7F9F8] px-3.5 py-2.5 text-sm leading-relaxed text-slate-700">
                <strong>ব্যাখ্যা:</strong> {q.explanation}
              </p>
            </div>
          )
        })}
      </section>
    </div>
  )
}
