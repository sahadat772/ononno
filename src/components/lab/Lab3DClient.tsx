'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Moon,
  Pause,
  Play,
  Sun,
} from 'lucide-react'
import {
  createScienceLabController,
  type LabCameraPreset,
  type LabLightingMood,
  type LabSceneMode,
} from '@/lib/three/science-lab-scene'

const ORRERY_PRESETS: Array<{ id: LabCameraPreset; label: string }> = [
  { id: 'overview', label: 'সার্বিক' },
  { id: 'focus', label: 'পৃথিবী ও চাঁদ' },
  { id: 'top', label: 'উপর থেকে' },
  { id: 'detail', label: 'শনি বলয়' },
]

const ATOM_PRESETS: Array<{ id: LabCameraPreset; label: string }> = [
  { id: 'overview', label: 'সার্বিক' },
  { id: 'focus', label: 'নিউক্লিয়াস' },
  { id: 'top', label: 'উপর থেকে' },
  { id: 'detail', label: 'ইলেকট্রন স্তর' },
]

export default function Lab3DClient() {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<ReturnType<typeof createScienceLabController> | null>(null)

  const [mode, setMode] = useState<LabSceneMode>('orrery')
  const [mood, setMood] = useState<LabLightingMood>('studio')
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(false)
  const [explode, setExplode] = useState(0)
  const [preset, setPreset] = useState<LabCameraPreset>('overview')
  const [presetNonce, setPresetNonce] = useState(0)
  const [dockOpen, setDockOpen] = useState(true)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return
    const controller = createScienceLabController(container, {
      mode: 'orrery',
      mood: 'studio',
      speed: 1,
      explode: 0,
      preset: 'overview',
      presetNonce: 0,
    })
    controllerRef.current = controller
    return () => {
      controller.dispose()
      controllerRef.current = null
    }
  }, [])

  useEffect(() => {
    controllerRef.current?.setState({
      mode,
      mood,
      speed: paused ? 0 : speed,
      explode,
      preset,
      presetNonce,
    })
  }, [mode, mood, speed, paused, explode, preset, presetNonce])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const isDark = mood === 'observatory'
  const presets = mode === 'orrery' ? ORRERY_PRESETS : ATOM_PRESETS
  const surfaceClass = isDark
    ? 'bg-[#0f1d20]/90 text-slate-100 border-slate-700/80'
    : 'bg-white/92 text-slate-900 border-slate-200'

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#E8EFEA]">
      {/* Isolated full-bleed WebGL container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Minimal top-left title badge (solid/rgba surface — no backdrop-blur over WebGL) */}
      <div
        className={`fixed left-4 top-4 z-20 flex items-center gap-3 rounded-xl border px-3.5 py-2 shadow-sm ${surfaceClass}`}
      >
        <Link
          href="/lab"
          aria-label="ল্যাবে ফিরুন"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
            isDark
              ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
              : 'border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="pr-1">
          <h1
            className="text-sm font-bold leading-tight sm:text-base"
            style={{ fontFamily: '"Noto Serif Bengali", Georgia, serif' }}
          >
            ৩ডি বিজ্ঞান ল্যাব
          </h1>
          <p className={`text-[11px] ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
            {mode === 'orrery' ? 'সৌরজগৎ অরারি · ৬ গ্রহ' : 'কার্বন-১২ পরমাণু মডেল'}
          </p>
        </div>
      </div>

      {/* Collapsible unified bottom control dock (zero side-panel clutter, no backdrop-filter) */}
      <div className="fixed bottom-4 left-1/2 z-20 flex w-full max-w-[920px] -translate-x-1/2 flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          className={`mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border px-3 py-1 text-xs font-semibold shadow-sm transition-colors ${surfaceClass}`}
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'নিয়ন্ত্রণ লুকান' : 'নিয়ন্ত্রণ দেখান'}
        </button>

        {dockOpen && (
          <div
            className={`w-full rounded-2xl border px-4 py-3 shadow-lg ${surfaceClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
              {/* Scene switch */}
              <div className="flex items-center gap-1 rounded-lg bg-slate-500/10 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('orrery')
                    setPreset('overview')
                    setPresetNonce((n) => n + 1)
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    mode === 'orrery'
                      ? 'bg-emerald-700 text-white'
                      : isDark
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  সৌরজগৎ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('atom')
                    setPreset('overview')
                    setPresetNonce((n) => n + 1)
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    mode === 'atom'
                      ? 'bg-emerald-700 text-white'
                      : isDark
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  পরমাণু
                </button>
              </div>

              {/* Camera presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPreset(p.id)
                      setPresetNonce((n) => n + 1)
                    }}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      preset === p.id
                        ? isDark
                          ? 'border-emerald-500 bg-emerald-600/25 text-emerald-200'
                          : 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : isDark
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Speed & play/pause */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? 'চালান' : 'থামান'}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md border ${
                    isDark
                      ? 'border-slate-700 hover:bg-slate-800'
                      : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <span>গতি</span>
                  <input
                    type="range"
                    min={0.2}
                    max={2.6}
                    step={0.1}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-20 accent-emerald-600"
                  />
                </label>
              </div>

              {/* Exploded layer slider */}
              <label className="flex items-center gap-2 text-xs font-medium">
                <span>স্তর</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={explode}
                  onChange={(e) => setExplode(Number(e.target.value))}
                  className="w-20 accent-emerald-600"
                />
              </label>

              {/* Lighting mood toggle */}
              <button
                type="button"
                onClick={() => setMood((m) => (m === 'studio' ? 'observatory' : 'studio'))}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  isDark
                    ? 'border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                {isDark ? 'স্টুডিও' : 'মানমন্দির'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
