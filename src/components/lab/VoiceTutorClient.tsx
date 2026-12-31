'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
} from 'lucide-react'

type TranscriptEntry = {
  id: string
  role: 'user' | 'assistant'
  text: string
}

type VoiceOption = {
  id: string
  label: string
  tone: string
}

type PersonaOption = {
  id: 'tutor' | 'story' | 'science' | 'english'
  label: string
  desc: string
}

const VOICES: VoiceOption[] = [
  { id: 'Zephyr', label: 'Zephyr', tone: 'উজ্জ্বল ও স্বাভাবিক' },
  { id: 'Kore', label: 'Kore', tone: 'শান্ত ও স্পষ্ট' },
  { id: 'Puck', label: 'Puck', tone: 'প্রাণবন্ত ও বন্ধুত্বপূর্ণ' },
  { id: 'Charon', label: 'Charon', tone: 'গম্ভীর ও স্থির' },
  { id: 'Fenrir', label: 'Fenrir', tone: 'উদ্যমী ও দৃঢ়' },
]

const PERSONAS: PersonaOption[] = [
  { id: 'tutor', label: 'বাংলা এআই শিক্ষক', desc: 'সকল শ্রেণির সহজ NCTB ব্যাখ্যা' },
  { id: 'story', label: 'গল্প-শিক্ষক (কিডস)', desc: 'ছোটদের জন্য রঙ, সংখ্যা ও গল্প' },
  { id: 'science', label: 'বিজ্ঞান ও গণিত মেন্টর', desc: 'ধাপে ধাপে সূত্র ও বাস্তব উদাহরণ' },
  { id: 'english', label: 'English Coach', desc: 'কথা বলে ইংরেজি অনুশীলন' },
]

const VISUALIZER_BAR_WEIGHTS = [0.45, 0.72, 1, 0.85, 0.58, 0.92, 0.64, 0.42]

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

export default function VoiceTutorClient() {
  const [voiceName, setVoiceName] = useState('Zephyr')
  const [persona, setPersona] = useState<'tutor' | 'story' | 'science' | 'english'>('tutor')
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected'>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [textInput, setTextInput] = useState('')
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])

  const wsRef = useRef<WebSocket | null>(null)
  const inputCtxRef = useRef<AudioContext | null>(null)
  const outputCtxRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set())
  const nextStartTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const sessionActiveRef = useRef(false)
  const transcriptEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [transcript])

  function stopPlaybackQueue() {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop()
      } catch {
        /* already stopped */
      }
    })
    activeSourcesRef.current.clear()
    nextStartTimeRef.current = 0
    setIsSpeaking(false)
  }

  function teardown(nextStatus: 'idle' = 'idle') {
    sessionActiveRef.current = false
    stopPlaybackQueue()

    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current.onaudioprocess = null
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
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
    setStatus(nextStatus)
  }

  useEffect(() => {
    return () => {
      teardown('idle')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function appendTranscript(role: 'user' | 'assistant', chunk: string) {
    const cleaned = chunk.trim()
    if (!cleaned) return
    setTranscript((prev) => {
      const last = prev[prev.length - 1]
      if (last && last.role === role) {
        const updated = [...prev]
        const separator =
          /[.,!?।:;]$/.test(last.text) || /^[.,!?।:;]/.test(cleaned) ? ' ' : ' '
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${separator}${cleaned}`.replace(/\s+/g, ' ').trim(),
        }
        return updated
      }
      return [
        ...prev,
        {
          id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          text: cleaned,
        },
      ]
    })
  }

  function scheduleOutputAudio(base64Chunk: string) {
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
    setIsSpeaking(true)
    source.onended = () => {
      activeSourcesRef.current.delete(source)
      if (activeSourcesRef.current.size === 0) {
        setIsSpeaking(false)
      }
    }
    source.start(startAt)
  }

  async function startConversation() {
    setError(null)
    setStatus('connecting')
    sessionActiveRef.current = true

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
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-ws`)
      wsRef.current = ws

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'start', voiceName, persona }))

        const source = inputCtx.createMediaStreamSource(stream)
        const processor = inputCtx.createScriptProcessor(4096, 1, 1)
        processorRef.current = processor
        source.connect(processor)
        processor.connect(inputCtx.destination)

        let lastUiLevelTime = 0
        processor.onaudioprocess = (event) => {
          if (!sessionActiveRef.current || isMutedRef.current) {
            if (performance.now() - lastUiLevelTime > 120) {
              setAudioLevel(0)
              lastUiLevelTime = performance.now()
            }
            return
          }
          const samples = event.inputBuffer.getChannelData(0)
          let sumSq = 0
          for (let i = 0; i < samples.length; i += 1) {
            sumSq += samples[i] * samples[i]
          }
          const rms = Math.sqrt(sumSq / samples.length)
          const now = performance.now()
          if (now - lastUiLevelTime > 80) {
            setAudioLevel(Math.min(1, rms * 5.2))
            lastUiLevelTime = now
          }

          if (ws.readyState === WebSocket.OPEN) {
            const base64 = float32ToPcm16Base64(samples)
            ws.send(JSON.stringify({ type: 'audio', audio: base64 }))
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
            if (msg.status === 'connected') {
              setStatus('connected')
            } else if (msg.status === 'closed') {
              teardown('idle')
            }
          } else if (msg.type === 'audio' && msg.audio) {
            scheduleOutputAudio(msg.audio)
          } else if (msg.type === 'interrupted') {
            stopPlaybackQueue()
          } else if (msg.type === 'inputTranscript' && msg.text) {
            appendTranscript('user', msg.text)
          } else if (msg.type === 'outputTranscript' && msg.text) {
            appendTranscript('assistant', msg.text)
          } else if (msg.type === 'error' && msg.message) {
            setError(msg.message)
            teardown('idle')
          }
        } catch {
          /* ignore malformed frames */
        }
      }

      ws.onerror = () => {
        setError('ভয়েস সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।')
        teardown('idle')
      }

      ws.onclose = () => {
        if (sessionActiveRef.current) {
          teardown('idle')
        }
      }
    } catch {
      setError('মাইক্রোফোন ব্যবহারের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস পরীক্ষা করুন।')
      teardown('idle')
    }
  }

  function handleSendText(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = textInput.trim()
    if (!trimmed || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return
    wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }))
    appendTranscript('user', trimmed)
    setTextInput('')
  }

  const activeLevel = status === 'connected' ? (isSpeaking ? 0.85 : audioLevel) : 0

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Voice Stage */}
      <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
              রিয়েল-টাইম কথোপকথন
            </p>
            <h2
              className="mt-1 text-2xl font-bold text-slate-900"
              style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
            >
              {status === 'connected'
                ? isSpeaking
                  ? 'শিক্ষক কথা বলছেন'
                  : isMuted
                    ? 'মাইক্রোফোন মিউট করা'
                    : 'আপনি বলুন, শুনছি'
                : status === 'connecting'
                  ? 'সংযোগ হচ্ছে...'
                  : 'কথা বলার জন্য প্রস্তুত'}
            </h2>
          </div>

          {/* Compositor-safe bar visualizer */}
          <div className="flex h-36 items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-[#F4F8F6] px-6">
            {VISUALIZER_BAR_WEIGHTS.map((weight, idx) => {
              const scale =
                status === 'connected'
                  ? Math.max(0.18, Math.min(1, activeLevel * weight + 0.14))
                  : 0.18
              return (
                <div
                  key={idx}
                  className="h-24 w-3 origin-center rounded-full transition-transform duration-100"
                  style={{
                    transform: `scaleY(${scale.toFixed(3)})`,
                    backgroundColor: isSpeaking ? '#047857' : '#10B981',
                    opacity: status === 'connected' ? 0.95 : 0.35,
                  }}
                />
              )
            })}
          </div>

          {/* Persona selection */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-slate-600">
              শিক্ষকের ধরন
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PERSONAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={status !== 'idle'}
                  onClick={() => setPersona(item.id)}
                  className={`rounded-xl border p-3 text-left transition-colors disabled:opacity-60 ${
                    persona === item.id
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Voice selection */}
          <div className="space-y-2">
            <label htmlFor="voice-select" className="block text-xs font-semibold text-slate-600">
              কণ্ঠস্বর নির্বাচন
            </label>
            <div className="relative">
              <Volume2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                id="voice-select"
                value={voiceName}
                disabled={status !== 'idle'}
                onChange={(e) => setVoiceName(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-[#F7F9F8] pl-9 pr-4 text-sm font-medium text-slate-800 focus:border-emerald-600 focus:outline-none disabled:opacity-60"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} — {v.tone}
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

        {/* Call controls */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {status === 'idle' ? (
            <button
              type="button"
              onClick={() => void startConversation()}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              <Mic className="h-4 w-4" />
              কথোপকথন শুরু করুন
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
                onClick={() => teardown('idle')}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
              >
                <PhoneOff className="h-4 w-4" />
                শেষ করুন
              </button>
            </>
          )}
        </div>
      </section>

      {/* Right: Live Transcript + Text Input */}
      <section className="flex min-h-[460px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-sm font-bold text-slate-900">সরাসরি কথোপকথনের বিবরণ</h3>
          {transcript.length > 0 && (
            <button
              type="button"
              onClick={() => setTranscript([])}
              className="text-xs font-medium text-slate-500 hover:text-emerald-700"
            >
              পরিষ্কার করুন
            </button>
          )}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {transcript.length === 0 ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center text-sm text-slate-500">
              <p className="max-w-sm leading-relaxed">
                শুরু করার পর সরাসরি বাংলায় বা ইংরেজিতে প্রশ্ন করুন — আপনার কথা ও শিক্ষকের উত্তর এখানে রিয়েল-টাইমে দেখা যাবে।
              </p>
            </div>
          ) : (
            transcript.map((entry) => (
              <div
                key={entry.id}
                className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    entry.role === 'user'
                      ? 'bg-emerald-700 text-white'
                      : 'border border-slate-200 bg-[#F7F9F8] text-slate-800'
                  }`}
                >
                  <p className="mb-1 text-[11px] font-semibold opacity-75">
                    {entry.role === 'user' ? 'আপনি' : 'অনন্য শিক্ষক'}
                  </p>
                  <p>{entry.text}</p>
                </div>
              </div>
            ))
          )}
          <div ref={transcriptEndRef} />
        </div>

        <form
          onSubmit={handleSendText}
          className="flex items-center gap-2 border-t border-slate-200 bg-[#F7F9F8] p-4"
        >
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            disabled={status !== 'connected'}
            placeholder={
              status === 'connected'
                ? 'কথোপকথনের মাঝে প্রশ্ন লিখেও পাঠাতে পারেন...'
                : 'বার্তা পাঠাতে আগে কথোপকথন শুরু করুন'
            }
            className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
          />
          <button
            type="submit"
            disabled={status !== 'connected' || !textInput.trim()}
            aria-label="পাঠান"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white transition-colors hover:bg-emerald-800 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </section>
    </div>
  )
}
