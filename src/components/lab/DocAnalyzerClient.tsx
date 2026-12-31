'use client'

import { useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  Check,
  Copy,
  FileSpreadsheet,
  FileText,
  Loader2,
  Presentation,
  Upload,
  X,
} from 'lucide-react'

type AnalyzeMode = 'summary' | 'extract' | 'qa'

type StructuredDocData = {
  title: string
  documentType: string
  summary: string
  keyTopics: string[]
  keyFacts: Array<{ label: string; value: string }>
  practiceQuestions: string[]
}

const ACCEPTED_TYPES = '.pdf,.docx,.xlsx,.pptx'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function UploadedFileIcon({ fileName }: { fileName: string }) {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.xlsx')) return <FileSpreadsheet className="h-6 w-6" />
  if (lower.endsWith('.pptx')) return <Presentation className="h-6 w-6" />
  return <FileText className="h-6 w-6" />
}

export default function DocAnalyzerClient() {
  const [file, setFile] = useState<File | null>(null)
  const [mode, setMode] = useState<AnalyzeMode>('summary')
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [markdownResult, setMarkdownResult] = useState<string | null>(null)
  const [structuredResult, setStructuredResult] = useState<StructuredDocData | null>(null)
  const [copied, setCopied] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  function handleFileSelect(picked: File | undefined) {
    if (!picked) return
    const lower = picked.name.toLowerCase()
    if (
      !lower.endsWith('.pdf') &&
      !lower.endsWith('.docx') &&
      !lower.endsWith('.xlsx') &&
      !lower.endsWith('.pptx')
    ) {
      setError('শুধু .pdf, .docx, .xlsx অথবা .pptx ফাইল আপলোড করুন।')
      return
    }
    if (picked.size > 15 * 1024 * 1024) {
      setError('ফাইলের সাইজ সর্বোচ্চ ১৫ MB হতে পারবে।')
      return
    }
    setError(null)
    setFile(picked)
    setMarkdownResult(null)
    setStructuredResult(null)
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault()
    if (!file) {
      setError('আগে একটি PDF, Word, Excel অথবা PowerPoint ফাইল নির্বাচন করুন।')
      return
    }
    if (mode === 'qa' && !question.trim()) {
      setError('ফাইল থেকে জানার জন্য একটি প্রশ্ন লিখুন।')
      return
    }

    setLoading(true)
    setError(null)
    setMarkdownResult(null)
    setStructuredResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('mode', mode)
      if (question.trim()) formData.append('question', question.trim())

      const res = await fetch('/api/analyze-doc', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'ফাইল বিশ্লেষণ সম্পন্ন হয়নি।')
        return
      }
      if (data.mode === 'extract' && data.structured) {
        setStructuredResult(data.structured as StructuredDocData)
      } else if (typeof data.text === 'string') {
        setMarkdownResult(data.text)
      }
    } catch {
      setError('নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।')
    } finally {
      setLoading(false)
    }
  }

  async function copyOutput() {
    const text =
      markdownResult ??
      (structuredResult ? JSON.stringify(structuredResult, null, 2) : '')
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore clipboard failures */
    }
  }


  return (
    <div className="space-y-8">
      <form
        onSubmit={(e) => void handleAnalyze(e)}
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files?.[0])}
        />

        {/* Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            handleFileSelect(e.dataTransfer.files?.[0])
          }}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
            file
              ? 'border-emerald-300 bg-emerald-50/40'
              : 'border-slate-300 bg-[#F7F9F8] hover:border-emerald-400'
          }`}
        >
          {file ? (
            <div className="flex flex-wrap items-center justify-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-200 bg-white text-emerald-700">
                <UploadedFileIcon fileName={file.name} />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-slate-900">{file.name}</p>
                <p className="text-xs text-slate-500">{formatBytes(file.size)} · বিশ্লেষণের জন্য প্রস্তুত</p>
              </div>
              <button
                type="button"
                aria-label="ফাইল সরান"
                onClick={() => {
                  setFile(null)
                  setMarkdownResult(null)
                  setStructuredResult(null)
                  if (inputRef.current) inputRef.current.value = ''
                }}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:text-rose-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-emerald-700">
                <Upload className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                PDF, Word (.docx), Excel (.xlsx) অথবা PowerPoint (.pptx) ফাইল এখানে ছাড়ুন
              </p>
              <p className="mt-1 text-xs text-slate-500">সর্বোচ্চ ১৫ MB ফাইল সাইজ</p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-4 inline-flex h-10 items-center rounded-lg border border-emerald-700 bg-white px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
              >
                ফাইল নির্বাচন করুন
              </button>
            </>
          )}
        </div>

        {/* Mode selector */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'summary' as const, label: 'মূল সারসংক্ষেপ' },
            { id: 'extract' as const, label: 'স্ট্রাকচার্ড ডেটা' },
            { id: 'qa' as const, label: 'ফাইল থেকে প্রশ্নোত্তর' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                mode === item.id
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-slate-200 bg-[#F7F9F8] text-slate-700 hover:border-emerald-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Prompt / Question input */}
        <div className="mt-4">
          <label htmlFor="doc-question" className="block text-xs font-semibold text-slate-600">
            {mode === 'qa'
              ? 'আপনার প্রশ্ন (আবশ্যক)'
              : 'বিশেষ নির্দেশনা বা ফোকাস (ঐচ্ছিক)'}
          </label>
          <textarea
            id="doc-question"
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              mode === 'qa'
                ? 'যেমন: এই নোটের তৃতীয় অধ্যায়ের মূল সূত্রগুলো কী?'
                : 'যেমন: গুরুত্বপূর্ণ সংজ্ঞা ও পরীক্ষার জন্য সম্ভাব্য পয়েন্টগুলো আলাদা করে দিন...'
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F7F9F8] px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={loading || !file}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                বিশ্লেষণ চলছে...
              </>
            ) : (
              'ফাইল বিশ্লেষণ করুন'
            )}
          </button>
        </div>
      </form>

      {/* Output: Markdown */}
      {markdownResult && (
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
            <h2
              className="text-xl font-bold text-slate-900"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              বিশ্লেষণের ফলাফল
            </h2>
            <button
              type="button"
              onClick={() => void copyOutput()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'কপি হয়েছে' : 'কপি করুন'}
            </button>
          </div>
          <div className="prose prose-slate max-w-none prose-headings:font-bold prose-a:text-emerald-700">
            <ReactMarkdown>{markdownResult}</ReactMarkdown>
          </div>
        </section>
      )}

      {/* Output: Structured Data */}
      {structuredResult && (
        <section className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                {structuredResult.documentType}
              </p>
              <h2
                className="mt-1 text-2xl font-bold text-slate-900"
                style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
              >
                {structuredResult.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void copyOutput()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'কপি হয়েছে' : 'JSON কপি'}
            </button>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
            {structuredResult.summary}
          </p>

          {structuredResult.keyTopics.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">মূল বিষয়সমূহ</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {structuredResult.keyTopics.map((topic, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-900"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {structuredResult.keyFacts.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">গুরুত্বপূর্ণ তথ্য ও ডেটা</h3>
              <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <tbody className="divide-y divide-slate-200">
                    {structuredResult.keyFacts.map((fact, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F7F9F8]'}>
                        <th className="w-1/3 px-4 py-2.5 font-semibold text-slate-700">
                          {fact.label}
                        </th>
                        <td className="px-4 py-2.5 text-slate-800">{fact.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {structuredResult.practiceQuestions.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">অনুশীলনের প্রশ্ন</h3>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
                {structuredResult.practiceQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
