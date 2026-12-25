'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useSpeech, unlockSpeechAudio } from '@/hooks/useSpeech'
import { useSpeechRecognition, matchSpokenToExpected } from '@/hooks/useSpeechRecognition'
import { createClient } from '@/lib/supabase'
import { useAccess } from '@/hooks/useAccess'
import LockOverlay from '@/components/shared/LockOverlay'
import { letterIcon } from '@/lib/kids-letter-icons'
import { MatchingGame } from '@/components/kids/MatchingGame'

export type ExerciseType =
    | 'intro' | 'listen-repeat' | 'tap-correct' | 'bubble-pop' | 'letter-puzzle'
    | 'trace' | 'quiz' | 'pronounce' | 'archery-target' | 'word-builder' | 'matching'

export type Exercise = {
    id: string
    type: ExerciseType
    title: string
    voiceText: string
    content: string
    options?: string[]
    correctAnswer?: string
}

export type LessonConfig = {
    id: string
    letter: string
    word: string
    wordEn: string
    emoji: string
    color: string
    lang: 'bn-BD' | 'en-US' | 'ar-SA'
    backHref: string
    showDotCount?: boolean
    storyImage?: string
    letterImage?: string
    exercises: Exercise[]
}

const CELEBRATION = [
    { y: -320, x: -80 }, { y: -280, x: 120 },
    { y: -350, x: 40 }, { y: -260, x: -140 },
    { y: -300, x: 100 },
    { y: -340, x: -40 }, { y: -290, x: 160 },
    { y: -310, x: -120 },
]

function shuffleArray<T>(arr: T[]): T[] {
    const result = [...arr]
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]]
    }
    return result
}

function resolveVoiceLang(lesson: LessonConfig): 'bn-BD' | 'en-US' | 'ar-SA' {
    if (lesson.lang === 'bn-BD') return 'bn-BD'
    if (lesson.lang === 'en-US') return 'en-US'
    if (lesson.lang === 'ar-SA') return 'ar-SA'
    return 'bn-BD'
}

function WordBuilderGame({
    currentEx, lesson, speak, onSuccess,
}: {
    currentEx: Exercise
    lesson: LessonConfig
    speak: (t: string, lang: 'bn-BD' | 'en-US' | 'ar-SA') => void
    onSuccess: () => void
}) {
    const voiceLang = resolveVoiceLang(lesson)
    const target = (currentEx.correctAnswer || currentEx.content || '').trim()
    const tiles = useMemo(() => {
        const base = currentEx.options?.length ? [...currentEx.options] : target.split('')
        return shuffleArray(base)
    }, [currentEx.id, currentEx.options, target])
    const [built, setBuilt] = useState<string[]>([])
    const [pool, setPool] = useState<string[]>(tiles)
    const [wrong, setWrong] = useState(false)
    const [done, setDone] = useState(false)

    const [prevExKey, setPrevExKey] = useState(currentEx.id)
    if (prevExKey !== currentEx.id) {
        setPrevExKey(currentEx.id)
        setBuilt([])
        setPool(tiles)
        setWrong(false)
        setDone(false)
    }

    function pick(letter: string, idx: number) {
        if (done) return
        const nextBuilt = [...built, letter]
        const nextPool = pool.filter((_, i) => i !== idx)
        setBuilt(nextBuilt)
        setPool(nextPool)
        setWrong(false)
        speak(letter, voiceLang)
        const soFar = nextBuilt.join('')
        if (soFar === target) {
            setDone(true)
            setTimeout(() => onSuccess(), 600)
        } else if (nextBuilt.length >= target.length && soFar !== target) {
            setWrong(true)
        }
    }

    function reset() {
        setBuilt([])
        setPool(tiles)
        setWrong(false)
        setDone(false)
    }

    const icon = letterIcon(lesson.letter, lesson.emoji)
    const display = built.length ? built.join('') : '· · ·'

    return (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full text-center">
            <div className="mb-3 flex items-center justify-center gap-2">
                <span className="text-4xl">{icon}</span>
                <span className="text-sm font-bold text-slate-400">শব্দ সাজাও</span>
            </div>
            <p className="mb-2 text-sm text-slate-500">লক্ষ্য: <span className="font-bold text-amber-300">{target}</span></p>
            <div className={`mb-5 min-h-[3.75rem] rounded-2xl border-2 px-4 py-3 text-3xl font-black tracking-wide transition-colors ${
                done ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                : wrong ? 'border-red-400/50 bg-red-500/15 text-red-200'
                : 'border-amber-400/35 bg-amber-500/10 text-amber-100'
            }`}>
                {display}
            </div>
            <div className="mb-4 flex flex-wrap justify-center gap-2.5">
                {pool.map((letter, idx) => (
                    <motion.button
                        key={`${letter}-${idx}-${pool.length}`}
                        type="button"
                        whileTap={{ scale: 0.88 }}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 18, delay: idx * 0.03 }}
                        onClick={() => pick(letter, idx)}
                        className="grid size-14 place-items-center rounded-2xl border-2 border-sky-400/45 bg-sky-500/30 text-2xl font-black text-white shadow-lg shadow-sky-500/10"
                    >
                        {letter}
                    </motion.button>
                ))}
            </div>
            {wrong && <p className="mb-2 text-sm font-bold text-red-300">আবার চেষ্টা করো 💪</p>}
            {done && <p className="mb-2 text-sm font-bold text-emerald-300">সঠিক! 🎉</p>}
            <button type="button" onClick={reset} className="min-h-11 w-full rounded-2xl border border-white/15 bg-white/5 text-sm font-bold text-slate-300">
                ↻ আবার সাজাও
            </button>
        </motion.div>
    )
}

export default function LessonEngine({ lesson }: { lesson: LessonConfig }) {
    const router = useRouter()
    const { isPaid, canDoLesson, loading: accessLoading } = useAccess()
    const voiceLang = resolveVoiceLang(lesson)
    const safeBackHref = lesson.backHref.replace(/\/addition\/?$/, '')
    const { speak, stop: stopSpeak, status: speechStatus, isSpeaking, isLoading: speechLoading, unlock } = useSpeech()
    const {
        isListening, transcript, interimTranscript, error: micError,
        supported: micSupported, startListening, stopListening, resetTranscript,
    } = useSpeechRecognition()

    const [exIdx, setExIdx] = useState(0)
    const [hearts, setHearts] = useState(3)
    const [xp, setXp] = useState(0)
    const [stars, setStars] = useState(0)
    const [selected, setSelected] = useState<string | null>(null)
    const [showCelebration, setShowCelebration] = useState(false)
    const [hasDrawn, setHasDrawn] = useState(false)
    const [saving, setSaving] = useState(false)
    const [saveError, setSaveError] = useState<string | null>(null)
    const [voiceResult, setVoiceResult] = useState<'idle' | 'correct' | 'wrong'>('idle')
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const isDrawing = useRef(false)
    const voiceHandled = useRef(false)

    const currentEx = lesson.exercises[exIdx]
    const totalSteps = lesson.exercises.length
    const isResult = exIdx >= totalSteps
    const progressPct = totalSteps ? (exIdx / totalSteps) * 100 : 0
    const icon = letterIcon(lesson.letter, lesson.emoji)

    useEffect(() => {
        unlockSpeechAudio()
        unlock()
    }, [unlock])

    useEffect(() => {
        if (!currentEx || isResult) return
        const timer = setTimeout(() => {
            unlockSpeechAudio()
            speak(currentEx.voiceText, voiceLang)
        }, 500)
        return () => clearTimeout(timer)
    }, [exIdx, currentEx, speak, voiceLang, isResult])

    const [prevExIdx, setPrevExIdx] = useState(exIdx)
    if (prevExIdx !== exIdx) {
        setPrevExIdx(exIdx)
        setVoiceResult('idle')
    }

    useEffect(() => {
        voiceHandled.current = false
        resetTranscript()
    }, [exIdx, resetTranscript])

    useEffect(() => {
        if (!transcript || isListening || voiceHandled.current) return
        if (currentEx?.type !== 'listen-repeat' && currentEx?.type !== 'pronounce') return
        voiceHandled.current = true
        const expected = currentEx.content
        const correct = matchSpokenToExpected(transcript, expected)
        const timer = setTimeout(() => {
            if (correct) {
                setVoiceResult('correct')
                setXp((x) => x + 10)
                celebrate()
                setTimeout(() => nextEx(), 1400)
            } else {
                setVoiceResult('wrong')
                setHearts((h) => Math.max(0, h - 1))
                setTimeout(() => {
                    setVoiceResult('idle')
                    voiceHandled.current = false
                    resetTranscript()
                }, 1800)
            }
        }, 0)
        return () => clearTimeout(timer)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transcript, isListening])

    function celebrate() {
        setShowCelebration(true)
        speak(voiceLang === 'en-US' ? 'Well done!' : 'শাবাশ!', voiceLang === 'en-US' ? 'en-US' : 'bn-BD')
        setTimeout(() => setShowCelebration(false), 1600)
    }

    function nextEx() {
        try { stopListening() } catch { /* */ }
        resetTranscript()
        setVoiceResult('idle')
        voiceHandled.current = false
        const next = exIdx + 1
        if (next < totalSteps) {
            setExIdx(next)
            setSelected(null)
            setHasDrawn(false)
            clearCanvas()
        } else {
            const pct = totalSteps ? (xp / (totalSteps * 10)) * 100 : 0
            setStars(pct >= 85 ? 3 : pct >= 55 ? 2 : 1)
            setExIdx(totalSteps)
            setShowCelebration(true)
            setTimeout(() => setShowCelebration(false), 2200)
            try {
                speak(voiceLang === 'en-US' ? 'Lesson complete! Well done!' : 'লেসন শেষ! শাবাশ!', voiceLang === 'en-US' ? 'en-US' : 'bn-BD')
            } catch { /* */ }
        }
    }

    function handleSelect(option: string) {
        if (selected !== null) return
        setSelected(option)
        const correct = option === currentEx?.correctAnswer
        if (correct) {
            celebrate()
            setXp((x) => x + 10)
        } else {
            setHearts((h) => Math.max(0, h - 1))
        }
        setTimeout(() => nextEx(), 1200)
    }

    function toggleMic() {
        try {
            unlockSpeechAudio()
            unlock()
            if (isListening) {
                stopListening()
            } else {
                stopSpeak()
                resetTranscript()
                setVoiceResult('idle')
                voiceHandled.current = false
                startListening(voiceLang)
            }
        } catch { /* */ }
    }

    function replayVoice() {
        unlockSpeechAudio()
        unlock()
        if (currentEx?.voiceText) speak(currentEx.voiceText, voiceLang)
    }

    function getPos(e: React.TouchEvent | React.MouseEvent, canvas: HTMLCanvasElement) {
        const rect = canvas.getBoundingClientRect()
        if ('touches' in e) return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top }
        return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top }
    }
    function startDraw(e: React.TouchEvent | React.MouseEvent) {
        isDrawing.current = true
        setHasDrawn(true)
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const { x, y } = getPos(e, canvas)
        ctx.beginPath()
        ctx.moveTo(x, y)
    }
    function draw(e: React.TouchEvent | React.MouseEvent) {
        if (!isDrawing.current) return
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const { x, y } = getPos(e, canvas)
        ctx.lineTo(x, y)
        ctx.strokeStyle = '#a78bfa'
        ctx.lineWidth = 7
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.stroke()
    }
    function endDraw() { isDrawing.current = false }
    function clearCanvas() {
        const canvas = canvasRef.current
        if (!canvas) return
        canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
        setHasDrawn(false)
    }

    async function finishAndSave() {
        if (saving) return
        setSaving(true)
        setSaveError(null)
        try {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) {
                setSaveError('লগইন নেই')
                setSaving(false)
                return
            }
            const maxXp = Math.max(totalSteps * 10, 1)
            const scorePct = Math.min(100, Math.round((xp / maxXp) * 100))
            const { error } = await supabase.from('learning_progress').upsert({
                user_id: user.id,
                lesson_id: String(lesson.id),
                status: 'completed',
                score: scorePct,
                xp_earned: Math.max(xp, 10),
                completed_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            }, { onConflict: 'user_id,lesson_id' })
            if (error) {
                setSaveError(error.message)
                setSaving(false)
                return
            }
            try {
                const key = `kids_progress_${user.id}`
                const prev = JSON.parse(sessionStorage.getItem(key) || '{}')
                prev[String(lesson.id)] = { completed: true, stars, score: scorePct, xp }
                sessionStorage.setItem(key, JSON.stringify(prev))
            } catch { /* */ }
            router.push(safeBackHref)
            router.refresh()
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : 'সেভ ব্যর্থ')
            setSaving(false)
        }
    }

    if (accessLoading) {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-[#0a0a1a] text-white">
                <p className="animate-pulse text-sm">লোড…</p>
            </div>
        )
    }

    if (!canDoLesson) {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-[#0a0a1a] p-4">
                <LockOverlay type="daily_limit" />
            </div>
        )
    }

    return (
        <div className="relative min-h-dvh overflow-x-hidden bg-[#0a0a1a] text-white">
            {showCelebration && (
                <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
                    {CELEBRATION.map((c, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                            animate={{ opacity: 0, y: c.y, x: c.x, scale: 0.4 }}
                            transition={{ duration: 1.5, ease: 'easeOut' }}
                            className="absolute left-1/2 top-1/2 text-3xl"
                        >
                            {['⭐', '🎉', '✨', '💫', '🌟', '🔥', '💚', '🏆'][i % 8]}
                        </motion.div>
                    ))}
                </div>
            )}

            <div className="mx-auto max-w-lg px-4 pb-10 pt-4">
                <div className="mb-4 flex items-center justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => router.push(safeBackHref)}
                        className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300"
                    >
                        ← ফিরে যাও
                    </button>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-rose-400">{'❤️'.repeat(Math.max(0, hearts))}</span>
                        <span className="font-bold text-amber-300">⚡{xp}</span>
                    </div>
                </div>

                <div className="mb-4 h-2.5 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/5">
                    <div
                        className={`h-full rounded-full bg-gradient-to-r ${lesson.color} transition-all duration-500`}
                        style={{ width: `${isResult ? 100 : progressPct}%` }}
                    />
                </div>

                <AnimatePresence mode="wait">
                    <motion.div
                        key={isResult ? 'result' : exIdx}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl"
                    >
                        {!isResult && currentEx && (
                            <div className="mb-3 flex flex-col items-center gap-2">
                                <button
                                    type="button"
                                    onClick={replayVoice}
                                    disabled={speechLoading}
                                    className={`flex min-h-12 w-full max-w-sm items-center justify-center gap-2 rounded-2xl border-2 px-4 text-sm font-black transition active:scale-[0.98] ${
                                        isSpeaking
                                            ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                                            : speechStatus.phase === 'error'
                                              ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                                              : 'border-sky-400/40 bg-sky-500/15 text-white'
                                    }`}
                                >
                                    {speechLoading ? '⬇️ লোড…' : isSpeaking ? '🔊 শুনছো…' : '🔊 আবার শোনো'}
                                </button>
                                {speechStatus.phase === 'error' && (
                                    <p className="text-center text-xs text-amber-300">{speechStatus.message}</p>
                                )}
                            </div>
                        )}

                        {isResult ? (
                            <div className="relative overflow-hidden py-2 text-center">
                                <div className="pointer-events-none absolute -left-10 -top-8 size-28 rounded-full bg-amber-400/20 blur-3xl" />
                                <div className="pointer-events-none absolute -bottom-10 -right-8 size-32 rounded-full bg-violet-500/20 blur-3xl" />
                                <div className="relative">
                                    <motion.div
                                        initial={{ scale: 0.5, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                                        className="mx-auto mb-3 grid size-20 place-items-center rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/25 via-orange-500/15 to-rose-500/20 text-5xl shadow-lg shadow-amber-500/20"
                                    >
                                        {icon}
                                    </motion.div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300/70">
                                        Lesson complete · শাবাশ
                                    </p>
                                    <h2 className="mt-1 text-2xl font-black text-white sm:text-3xl">লেসন শেষ!</h2>
                                    <p className="mt-1 text-sm text-slate-400">
                                        {lesson.word || lesson.letter} · তুমি পেরেছো
                                    </p>
                                    <div className="mx-auto mt-4 flex max-w-xs items-center justify-center gap-1.5">
                                        {[1, 2, 3].map((n) => (
                                            <motion.span
                                                key={n}
                                                initial={{ scale: 0, rotate: -30 }}
                                                animate={{ scale: 1, rotate: 0 }}
                                                transition={{ delay: 0.15 + n * 0.12, type: 'spring', stiffness: 400 }}
                                                className={`text-3xl ${n <= stars ? '' : 'opacity-25 grayscale'}`}
                                            >
                                                ⭐
                                            </motion.span>
                                        ))}
                                    </div>
                                    <div className="mt-5 grid grid-cols-3 gap-2">
                                        <div className="rounded-2xl border border-white/10 bg-black/25 px-2 py-3">
                                            <div className="text-base">⚡</div>
                                            <p className="text-lg font-black text-amber-300">{xp}</p>
                                            <p className="text-[10px] text-slate-500">XP</p>
                                        </div>
                                        <div className="rounded-2xl border border-white/10 bg-black/25 px-2 py-3">
                                            <div className="text-base">⭐</div>
                                            <p className="text-lg font-black text-yellow-200">{stars}</p>
                                            <p className="text-[10px] text-slate-500">Stars</p>
                                        </div>
                                        <div className="rounded-2xl border border-white/10 bg-black/25 px-2 py-3">
                                            <div className="text-base">❤️</div>
                                            <p className="text-lg font-black text-rose-300">{hearts}</p>
                                            <p className="text-[10px] text-slate-500">Hearts</p>
                                        </div>
                                    </div>
                                    <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2.5 text-left">
                                        <p className="text-[11px] font-bold text-emerald-200">
                                            {stars >= 3
                                                ? '🔥 পারফেক্ট! সবকিছু দারুণ হয়েছে'
                                                : stars === 2
                                                  ? '💪 ভালো করেছো — আর একটু চেষ্টায় ৩ স্টার'
                                                  : '🌱 শুরু ভালো — আবার চেষ্টা করলে আরও XP'}
                                        </p>
                                        <p className="mt-0.5 text-[10px] text-slate-400">
                                            স্কোর সেভ হলে Daily Path ও streak আপডেট হবে
                                        </p>
                                    </div>
                                    {saveError && (
                                        <p className="mt-3 text-sm font-semibold text-red-300">{saveError}</p>
                                    )}
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => void finishAndSave()}
                                        className={`mt-5 min-h-12 w-full rounded-2xl bg-gradient-to-r ${lesson.color} px-4 text-sm font-black text-white shadow-lg transition active:scale-[0.98] disabled:opacity-60`}
                                    >
                                        {saving ? 'সেভ হচ্ছে…' : '✓ সম্পন্ন · সেভ ও ফিরে যাও'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => router.push(safeBackHref)}
                                        className="mt-2 min-h-11 w-full rounded-2xl border border-white/12 bg-white/5 text-xs font-bold text-slate-400"
                                    >
                                        পরে সেভ · শুধু ফিরে যাও
                                    </button>
                                </div>
                            </div>
                        ) : currentEx?.type === 'intro' ? (
                            <div className="py-4 text-center">
                                <p className="mb-3 text-6xl">{icon}</p>
                                <h2 className="mb-2 text-2xl font-black">{currentEx.title}</h2>
                                <p className="mb-6 text-slate-300">{currentEx.content}</p>
                                <button type="button" onClick={() => nextEx()} className={`min-h-12 w-full rounded-2xl bg-gradient-to-r ${lesson.color} text-sm font-black`}>শুরু করো →</button>
                            </div>
                        ) : currentEx?.type === 'listen-repeat' || currentEx?.type === 'pronounce' ? (
                            <div className="py-2 text-center">
                                <h2 className="mb-2 text-lg font-black">{currentEx.title}</h2>
                                <p className="mb-4 text-3xl font-black text-amber-200">{currentEx.content}</p>
                                <button type="button" onClick={toggleMic} className={`mb-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 text-sm font-black ${
                                    isListening ? 'border-rose-400/50 bg-rose-500/20 text-rose-100'
                                    : voiceResult === 'correct' ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                                    : voiceResult === 'wrong' ? 'border-red-400/50 bg-red-500/20 text-red-100'
                                    : 'border-violet-400/40 bg-violet-500/15 text-white'}`}>{isListening ? '🎤 শুনছি…' : voiceResult === 'correct' ? '✅ সঠিক!' : voiceResult === 'wrong' ? '❌ আবার বলো' : '🎤 বলে দেখাও'}</button>
                                {(transcript || interimTranscript) && <p className="mb-2 text-xs text-slate-400">শুনেছি: {transcript || interimTranscript}</p>}
                                {micError && <p className="mb-2 text-xs text-red-300">{micError}</p>}
                                {!micSupported && <p className="mb-2 text-xs text-amber-300">মাইক সাপোর্ট নেই — পরের ধাপে যাও</p>}
                                <button type="button" onClick={() => nextEx()} className="min-h-11 w-full rounded-2xl border border-white/15 bg-white/5 text-sm font-bold text-slate-300">পরের ধাপ →</button>
                            </div>
                        ) : currentEx?.type === 'quiz' || currentEx?.type === 'tap-correct' || currentEx?.type === 'bubble-pop' || currentEx?.type === 'archery-target' ? (
                            <div className="py-2 text-center">
                                <h2 className="mb-3 text-lg font-black">{currentEx.title}</h2>
                                <p className="mb-4 text-base text-slate-300">{currentEx.content}</p>
                                <div className="grid gap-2">
                                    {(currentEx.options || []).map((opt) => (
                                        <button key={opt} type="button" disabled={selected !== null} onClick={() => handleSelect(opt)} className={`min-h-12 rounded-2xl border-2 px-3 text-sm font-bold transition ${
                                            selected === null ? 'border-white/20 bg-white/10 text-white'
                                            : opt === currentEx.correctAnswer ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-100'
                                            : selected === opt ? 'border-red-400/50 bg-red-500/20 text-red-100'
                                            : 'border-white/10 bg-white/5 text-slate-500'}`}>{opt}</button>
                                    ))}
                                </div>
                            </div>
                        ) : currentEx?.type === 'matching' ? (
                            <MatchingGame currentEx={currentEx} lesson={lesson} speak={speak} onComplete={(ok) => {
                                if (ok) { setXp((x) => x + 10); celebrate(); setTimeout(() => nextEx(), 900) }
                                else setHearts((h) => Math.max(0, h - 1))
                            }} />
                        ) : currentEx?.type === 'word-builder' || currentEx?.type === 'letter-puzzle' ? (
                            <WordBuilderGame currentEx={currentEx} lesson={lesson} speak={speak} onSuccess={() => { setXp((x) => x + 10); celebrate(); setTimeout(() => nextEx(), 900) }} />
                        ) : currentEx?.type === 'trace' ? (
                            <div className="py-2 text-center">
                                <h2 className="mb-2 text-lg font-black">{currentEx.title}</h2>
                                <p className="mb-3 text-sm text-slate-400">{currentEx.content}</p>
                                <div className="mb-3 overflow-hidden rounded-2xl border border-white/15 bg-black/30">
                                    <canvas ref={canvasRef} width={320} height={200} className="mx-auto touch-none" onMouseDown={startDraw} onMouseMove={draw} onMouseUp={endDraw} onMouseLeave={endDraw} onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={endDraw} />
                                </div>
                                <div className="flex gap-2">
                                    <button type="button" onClick={clearCanvas} className="min-h-11 flex-1 rounded-2xl border border-white/15 bg-white/5 text-sm font-bold">মুছে ফেলো</button>
                                    <button type="button" disabled={!hasDrawn} onClick={() => { setXp((x) => x + 10); celebrate(); setTimeout(() => nextEx(), 900) }} className={`min-h-11 flex-1 rounded-2xl bg-gradient-to-r ${lesson.color} text-sm font-black disabled:opacity-40`}>ঠিক আছে →</button>
                                </div>
                            </div>
                        ) : (
                            <div className="py-6 text-center">
                                <p className="mb-4 text-slate-400">এই ধাপ এখনো তৈরি হয়নি</p>
                                <button type="button" onClick={() => nextEx()} className="min-h-11 w-full rounded-2xl border border-white/15 bg-white/5 text-sm font-bold">পরের ধাপ →</button>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    )
}
