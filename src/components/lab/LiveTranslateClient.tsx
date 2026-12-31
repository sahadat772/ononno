'use client'

import { useEffect, useRef, useState } from 'react'
import { Languages, Mic, MicOff, PhoneOff, Volume2 } from 'lucide-react'

type TranslationEntry = {
  id: string
  original: string
  translated: string
}

const TARGET_LANGUAGES = [
  { code: 'en', label: 'English (ইংরেজি)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'es', label: 'Español (Spanish)' },
  { code: 'fr', label: 'Français (French)' },
  { code: 'de', label: 'Deutsch (German)' },
  { code: 'ja', label: '日本語 (Japanese)' },
  { code: 'ko', label: '한국어 (Korean)' },
  { code: 'zh', label: '中文 (Chinese)' },
  { code: 'tr', label: 'Türkçe (Turkish)' },
  { code: 'id', label: 'Bahasa Indonesia' },
]

const VOICE_OPTIONS = [
  { id: 'mirror', label: 'বক্তার কণ্ঠের মতো (ডিফল্ট)' },
  { id: 'Kore', label: 'Kore — শান্ত ও স্পষ্ট' },
  { id: 'Zephyr', label: 'Zephyr — উজ্জ্বল ও স্বাভাবিক' },
  { id: 'Puck', label: 'Puck — প্রাণবন্ত' },
  { id: 'Charon', label: 'Charon — গম্ভীর' },
  { id: 'Fenrir', label: 'Fenrir — দৃঢ়' },
]

const BAR_WEIGHTS = [0.42, 0.76, 1, 0.88, 0.62, 0.9, 0.56, 0.38]

function float32ToPcm16Base64(float32: Float32Array): string {
  const pcm16 = new Int16Array(float32.length)
  for (let i = 0; i < float32.length; i += 1) {
    const s = Math.max(-1, Math.min(1, float32[i]))
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  const bytes = new Uint8Array(pcm16.buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i += 1) bytes[i] = binary.charCodeAt(i)
  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2))
  const out = new Float32Array(int16.length)
  for (let i = 0; i < int16.length; i += 1) {
    out[i] = int16[i] / 32768
  }
  return out
}

export default function LiveTranslateClient() {
  const [targetLang, setTargetLang] = useState('en')
  const [voiceMode, setVoiceMode] = useState('mirror')
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected'>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [entries, setEntries] = useState<TranslationEntry[]>([])

  const wsRef = useRef<WebSocket | null>(null)
  const inputCtxRef = useRef<AudioContext | null>(null)
  const outputCtxRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set())
  const nextStartTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const activeRef = useRef(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [entries])

  function stopPlayback() {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop()
      } catch {
        /* ignore */
      }
    })
    activeSourcesRef.current.clear()
    nextStartTimeRef.current = 0
    setIsPlaying(false)
  }

  function teardown() {
    activeRef.current = false
    stopPlayback()
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current.onaudioprocess = null
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close()
      inputCtxRef.current = null
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close()
      outputCtxRef.current = null
    }
    if (wsRef.current) {
      const ws = wsRef.current
      wsRef.current = null
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: 'stop' }))
        } catch {
          /* ignore */
        }
      }
      ws.close()
    }
    setAudioLevel(0)
    setStatus('idle')
  }

  useEffect(() => {
    return () => teardown()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function appendChunk(field: 'original' | 'translated', chunk: string) {
    const cleaned = chunk.trim()
    if (!cleaned) return
    setEntries((prev) => {
      const last = prev[prev.length - 1]
      if (!last) {
        return [
          {
            id: `${Date.now()}`,
            original: field === 'original' ? cleaned : '',
            translated: field === 'translated' ? cleaned : '',
          },
        ]
      }
      // If starting a new original utterance after a translation already came in, start a new card
      if (field === 'original' && last.translated && last.original.length > 0) {
        return [
          ...prev,
          { id: `${Date.now()}-${prev.length}`, original: cleaned, translated: '' },
        ]
      }
      const next = [...prev]
      const updated = { ...last }
      updated[field] = `${updated[field]} ${cleaned}`.replace(/\s+/g, ' ').trim()
      next[next.length - 1] = updated
      return next
    })
  }

  function scheduleAudio(base64Chunk: string) {
    const ctx = outputCtxRef.current
    if (!ctx) return
    const float32 = pcm16Base64ToFloat32(base64Chunk)
    if (float32.length === 0) return

    const buffer = ctx.createBuffer(1, float32.length, 24000)
    buffer.getChannelData(0).set(float32)

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)

    const now = ctx.currentTime
    if (nextStartTimeRef.current < now + 0.02) {
      nextStartTimeRef.current = now + 0.05
    }
    const startAt = nextStartTimeRef.current
    nextStartTimeRef.current += buffer.duration

    activeSourcesRef.current.add(source)
    setIsPlaying(true)
    source.onended = () => {
      activeSourcesRef.current.delete(source)
      if (activeSourcesRef.current.size === 0) setIsPlaying(false)
    }
    source.start(startAt)
  }

  async function startTranslation() {
    setError(null)
    setStatus('connecting')
    activeRef.current = true

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      streamRef.current = stream

      const inputCtx = new AudioContext({ sampleRate: 16000 })
      const outputCtx = new AudioContext({ sampleRate: 24000 })
      inputCtxRef.current = inputCtx
      outputCtxRef.current = outputCtx
      if (inputCtx.state === 'suspended') await inputCtx.resume()
      if (outputCtx.state === 'suspended') await outputCtx.resume()

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-translate-ws`)
      wsRef.current = ws

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            targetLanguageCode: targetLang,
            voiceName: voiceMode === 'mirror' ? undefined : voiceMode,
          }),
        )

        const source = inputCtx.createMediaStreamSource(stream)
        const processor = inputCtx.createScriptProcessor(4096, 1, 1)
        processorRef.current = processor
        source.connect(processor)
        processor.connect(inputCtx.destination)

        let lastUiTime = 0
        processor.onaudioprocess = (event) => {
          if (!activeRef.current || isMutedRef.current) {
            if (performance.now() - lastUiTime > 120) {
              setAudioLevel(0)
              lastUiTime = performance.now()
            }
            return
          }
          const samples = event.inputBuffer.getChannelData(0)
          let sumSq = 0
          for (let i = 0; i < samples.length; i += 1) sumSq += samples[i] * samples[i]
          const rms = Math.sqrt(sumSq / samples.length)
          const now = performance.now()
          if (now - lastUiTime > 80) {
            setAudioLevel(Math.min(1, rms * 5.2))
            lastUiTime = now
          }

          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'audio', audio: float32ToPcm16Base64(samples) }))
          }
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string
            status?: string
            audio?: string
            text?: string
            message?: string
          }
          if (msg.type === 'status') {
            if (msg.status === 'connected') setStatus('connected')
            if (msg.status === 'closed') teardown()
          } else if (msg.type === 'audio' && msg.audio) {
            scheduleAudio(msg.audio)
          } else if (msg.type === 'interrupted') {
            stopPlayback()
          } else if (msg.type === 'inputTranscript' && msg.text) {
            appendChunk('original', msg.text)
          } else if (msg.type === 'outputTranscript' && msg.text) {
            appendChunk('translated', msg.text)
          } else if (msg.type === 'error' && msg.message) {
            setError(msg.message)
            teardown()
          }
        } catch {
          /* ignore malformed frames */
        }
      }

      ws.onerror = () => {
        setError('অনুবাদ সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।')
        teardown()
      }

      ws.onclose = () => {
        if (activeRef.current) teardown()
      }
    } catch {
      setError('মাইক্রোফোন ব্যবহারের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস পরীক্ষা করুন।')
      teardown()
    }
  }

  const level = status === 'connected' ? (isPlaying ? 0.86 : audioLevel) : 0

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Controls */}
      <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
              Speech-to-Speech Interpreter
            </p>
            <h2
              className="mt-1 text-2xl font-bold text-slate-900"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              {status === 'connected'
                ? isPlaying
                  ? 'অনুবাদ শোনানো হচ্ছে'
                  : isMuted
                    ? 'মাইক্রোফোন মিউট'
                    : 'আপনি কথা বলুন...'
                : status === 'connecting'
                  ? 'সংযোগ হচ্ছে...'
                  : 'অনুবাদের জন্য প্রস্তুত'}
            </h2>
          </div>

          <div className="flex h-32 items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-[#F4F8F6] px-6">
            {BAR_WEIGHTS.map((weight, idx) => {
              const scale =
                status === 'connected'
                  ? Math.max(0.18, Math.min(1, level * weight + 0.14))
                  : 0.18
              return (
                <div
                  key={idx}
                  className="h-20 w-3 origin-center rounded-full transition-transform duration-100"
                  style={{
                    transform: `scaleY(${scale.toFixed(3)})`,
                    backgroundColor: isPlaying ? '#047857' : '#14b8a6',
                    opacity: status === 'connected' ? 0.95 : 0.35,
                  }}
                />
              )
            })}
          </div>

          <div className="space-y-2">
            <label htmlFor="target-lang" className="block text-xs font-semibold text-slate-600">
              কোন ভাষায় অনুবাদ শুনবেন
            </label>
            <div className="relative">
              <Languages className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                id="target-lang"
                value={targetLang}
                disabled={status !== 'idle'}
                onChange={(e) => setTargetLang(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-[#F7F9F8] pl-9 pr-4 text-sm font-medium text-slate-800 focus:border-emerald-600 focus:outline-none disabled:opacity-60"
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="translate-voice" className="block text-xs font-semibold text-slate-600">
              অনুবাদের কণ্ঠস্বর
            </label>
            <div className="relative">
              <Volume2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                id="translate-voice"
                value={voiceMode}
                disabled={status !== 'idle'}
                onChange={(e) => setVoiceMode(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-[#F7F9F8] pl-9 pr-4 text-sm font-medium text-slate-800 focus:border-emerald-600 focus:outline-none disabled:opacity-60"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {status === 'idle' ? (
            <button
              type="button"
              onClick={() => void startTranslation()}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              <Mic className="h-4 w-4" />
              লাইভ অনুবাদ শুরু করুন
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                className={`inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border px-5 text-sm font-semibold transition-colors ${
                  isMuted
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isMuted ? 'আনমিউট করুন' : 'মিউট করুন'}
              </button>
              <button
                type="button"
                onClick={teardown}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
              >
                <PhoneOff className="h-4 w-4" />
                থামান
              </button>
            </>
          )}
        </div>
      </section>

      {/* Live Dual Transcript */}
      <section className="flex min-h-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-sm font-bold text-slate-900">মূল কথা ও অনুবাদ</h3>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => setEntries([])}
              className="text-xs font-medium text-slate-500 hover:text-emerald-700"
            >
              পরিষ্কার করুন
            </button>
          )}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {entries.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-sm text-slate-500">
              <p className="max-w-sm leading-relaxed">
                শুরু করার পর যেকোনো ভাষায় কথা বলুন — মূল বক্তব্য ও নির্বাচিত ভাষার তাৎক্ষণিক অনুবাদ এখানে পাশাপাশি দেখা যাবে।
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="grid gap-3 rounded-2xl border border-slate-200 bg-[#F7F9F8] p-4 sm:grid-cols-2"
              >
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">আপনার কথা</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {entry.original || '...'}
                  </p>
                </div>
                <div className="border-t border-slate-200 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                  <p className="text-[11px] font-semibold text-emerald-700">অনুবাদ</p>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-slate-900">
                    {entry.translated || '...'}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </section>
    </div>
  )
}
