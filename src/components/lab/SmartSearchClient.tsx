'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  AudioLines,
  ImagePlus,
  Loader2,
  Mic,
  Search,
  Square,
  X,
} from 'lucide-react'
import ResilientPhoto from '@/components/shared/ResilientPhoto'

type SearchResultItem = {
  id: string
  type: 'course' | 'chapter'
  courseSlug: string
  courseTitle: string
  chapterTitle?: string
  track: 'kids' | 'primary' | 'secondary'
  badge: string
  image: string
  summary: string
  lessons: string[]
  score: number
  percent: number
}

const SAMPLE_QUERIES = [
  'গণিত ও বিজ্ঞান অনুশীলন',
  'রঙ, প্রাণী ও ফল পরিচিতি',
  'কম্পিউটার, ইন্টারনেট ও নিরাপত্তা',
  'স্বরবর্ণ, ব্যঞ্জনবর্ণ ও বাংলা পড়া',
]

const TRACK_FILTERS: Array<{ value: 'all' | 'kids' | 'primary' | 'secondary'; label: string }> = [
  { value: 'all', label: 'সব স্তর' },
  { value: 'kids', label: 'কিডস জোন' },
  { value: 'primary', label: 'প্রাইমারি' },
  { value: 'secondary', label: 'মাধ্যমিক ও HSC' },
]

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const comma = result.indexOf(',')
      resolve(comma >= 0 ? result.slice(comma + 1) : result)
    }
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি।'))
    reader.readAsDataURL(file)
  })
}

export default function SmartSearchClient() {
  const [query, setQuery] = useState('')
  const [track, setTrack] = useState<'all' | 'kids' | 'primary' | 'secondary'>('all')
  const [imageFile, setImageFile] = useState<{
    name: string
    mimeType: string
    base64: string
    previewUrl: string
  } | null>(null)
  const [audioFile, setAudioFile] = useState<{
    name: string
    mimeType: string
    base64: string
  } | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<SearchResultItem[] | null>(null)
  const [meta, setMeta] = useState<{ totalIndexed: number; modalities: string[]; notice?: string } | null>(null)

  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const audioInputRef = useRef<HTMLInputElement | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])

  async function handleImagePick(file: File | undefined) {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('শুধু PNG, JPEG বা WEBP ছবি নির্বাচন করুন।')
      return
    }
    if (file.size > 4.5 * 1024 * 1024) {
      setError('ছবির সাইজ ৪.৫ MB এর নিচে হতে হবে।')
      return
    }
    setError(null)
    try {
      const base64 = await fileToBase64(file)
      if (imageFile?.previewUrl) URL.revokeObjectURL(imageFile.previewUrl)
      setImageFile({
        name: file.name,
        mimeType: file.type,
        base64,
        previewUrl: URL.createObjectURL(file),
      })
    } catch {
      setError('ছবি পড়া যায়নি। আবার চেষ্টা করুন।')
    }
  }

  async function handleAudioPick(file: File | undefined) {
    if (!file) return
    if (file.size > 5.5 * 1024 * 1024) {
      setError('অডিও ফাইলের সাইজ ৫.৫ MB এর নিচে হতে হবে।')
      return
    }
    setError(null)
    try {
      const base64 = await fileToBase64(file)
      setAudioFile({
        name: file.name,
        mimeType: file.type || 'audio/mpeg',
        base64,
      })
    } catch {
      setError('অডিও ফাইল পড়া যায়নি।')
    }
  }

  async function toggleRecording() {
    if (isRecording) {
      mediaRecorderRef.current?.stop()
      setIsRecording(false)
      return
    }
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : 'audio/webm'
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data)
      }
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(audioChunksRef.current, { type: mimeType })
        const file = new File([blob], 'voice-query.webm', { type: mimeType })
        await handleAudioPick(file)
      }
      recorder.start()
      mediaRecorderRef.current = recorder
      setIsRecording(true)
    } catch {
      setError('মাইক্রোফোন ব্যবহারের অনুমতি পাওয়া যায়নি।')
    }
  }

  async function runSearch(overrideQuery?: string) {
    const activeQuery = (overrideQuery ?? query).trim()
    if (!activeQuery && !imageFile && !audioFile) {
      setError('খোঁজার জন্য কিছু লিখুন, ছবি দিন অথবা অডিও রেকর্ড করুন।')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/smart-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: activeQuery || undefined,
          imageBase64: imageFile?.base64,
          imageMimeType: imageFile?.mimeType,
          audioBase64: audioFile?.base64,
          audioMimeType: audioFile?.mimeType,
          track,
          topK: 9,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'সার্চ সম্পন্ন হয়নি।')
        setResults(null)
        return
      }
      setResults(data.results ?? [])
      setMeta({
        totalIndexed: data.totalIndexed ?? 0,
        modalities: data.modalities ?? [],
        notice: typeof data.notice === 'string' ? data.notice : undefined,
      })
    } catch {
      setError('নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Search Console */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void runSearch()
          }}
          className="space-y-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="যেকোনো বিষয়, প্রশ্ন বা অধ্যায়ের ভাবার্থ লিখুন..."
                className="h-12 w-full rounded-xl border border-slate-300 bg-[#F7F9F8] pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  খোঁজা হচ্ছে...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  স্মার্ট ম্যাচ
                </>
              )}
            </button>
          </div>

          {/* Multimodal input controls */}
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => void handleImagePick(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <ImagePlus className="h-4 w-4" />
              ছবি দিয়ে খুঁজুন
            </button>

            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => void handleAudioPick(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <AudioLines className="h-4 w-4" />
              অডিও ফাইল
            </button>

            <button
              type="button"
              onClick={() => void toggleRecording()}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors ${
                isRecording
                  ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800'
              }`}
            >
              {isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {isRecording ? 'রেকর্ডিং থামান' : 'ভয়েস রেকর্ড'}
            </button>

            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              {TRACK_FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setTrack(item.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    track === item.value
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Attached media previews */}
          {(imageFile || audioFile) && (
            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
              {imageFile && (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2 pr-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageFile.previewUrl}
                    alt={imageFile.name}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">{imageFile.name}</p>
                    <p className="text-[11px] text-emerald-700">ছবি যুক্ত হয়েছে</p>
                  </div>
                  <button
                    type="button"
                    aria-label="ছবি সরান"
                    onClick={() => {
                      URL.revokeObjectURL(imageFile.previewUrl)
                      setImageFile(null)
                    }}
                    className="ml-1 rounded-md p-1 text-slate-500 hover:bg-white hover:text-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {audioFile && (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                  <AudioLines className="h-5 w-5 text-emerald-700" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">{audioFile.name}</p>
                    <p className="text-[11px] text-emerald-700">অডিও যুক্ত হয়েছে</p>
                  </div>
                  <button
                    type="button"
                    aria-label="অডিও সরান"
                    onClick={() => setAudioFile(null)}
                    className="ml-1 rounded-md p-1 text-slate-500 hover:bg-white hover:text-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Sample prompts */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-slate-500">দ্রুত চেষ্টা করুন:</span>
            {SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample)
                  void runSearch(sample)
                }}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-800"
              >
                {sample}
              </button>
            ))}
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}
      </section>

      {/* Results */}
      {results !== null && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
            <h2
              className="text-xl font-bold text-slate-900"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              সবচেয়ে প্রাসঙ্গিক পাঠ ও কোর্স
            </h2>
            {meta && (
              <p className="text-xs font-medium text-slate-500">
                {meta.totalIndexed} টি সূচিকৃত পাঠ্য থেকে মিলানো হয়েছে
              </p>
            )}
          </div>

          {meta?.notice && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs font-medium leading-relaxed text-amber-900 sm:text-sm">
              {meta.notice}
            </div>
          )}

          {results.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
              নির্বাচিত স্তরে কোনো মিল পাওয়া যায়নি। অন্য স্তর বা ভিন্ন শব্দ দিয়ে চেষ্টা করুন।
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {results.map((item) => (
                <Link
                  key={item.id}
                  href={`/courses/${item.courseSlug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                >
                  <div className="relative h-40 overflow-hidden bg-slate-100">
                    <ResilientPhoto
                      src={item.image}
                      alt={item.courseTitle}
                      fallbackTitle={item.courseTitle}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 text-xs font-semibold text-white">
                      {item.type === 'chapter' ? 'অধ্যায় ম্যাচ' : 'কোর্স ম্যাচ'} · {item.badge}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-bold leading-snug text-slate-900 group-hover:text-emerald-800">
                        {item.chapterTitle ? item.chapterTitle : item.courseTitle}
                      </h3>
                      <span className="shrink-0 font-mono text-sm font-bold text-emerald-700">
                        {item.percent}%
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                        style={{ width: `${Math.max(4, item.percent)}%` }}
                      />
                    </div>

                    {item.chapterTitle && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">
                        {item.courseTitle}
                      </p>
                    )}

                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {item.summary}
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-4 text-xs font-semibold text-emerald-700">
                      <span>কোর্স দেখুন</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
