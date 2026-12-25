'use client'

import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'

interface TypewriterTextProps {
    texts: string[]
    speed?: number
    delay?: number
    mode?: 'loop' | 'once'
    startOnView?: boolean
    cursor?: boolean
    className?: string
    cursorClassName?: string
}

function splitGraphemes(text: string): string[] {
    if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
        const segmenter = new Intl.Segmenter('bn', { granularity: 'grapheme' })
        return Array.from(segmenter.segment(text), (part) => part.segment)
    }
    return Array.from(text)
}

function subscribeReducedMotion(callback: () => void) {
    if (typeof window === 'undefined') return () => {}
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    mq.addEventListener('change', callback)
    return () => mq.removeEventListener('change', callback)
}

function getReducedMotionSnapshot() {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function TypewriterText({
    texts,
    speed = 55,
    delay = 0,
    mode = 'loop',
    startOnView = false,
    cursor = true,
    className = '',
    cursorClassName = 'bg-emerald-700',
}: TypewriterTextProps) {
    const containerRef = useRef<HTMLSpanElement>(null)
    const reducedMotion = useSyncExternalStore(
        subscribeReducedMotion,
        getReducedMotionSnapshot,
        () => false
    )
    const [started, setStarted] = useState(!startOnView)
    const [textIndex, setTextIndex] = useState(0)
    const [charIndex, setCharIndex] = useState(0)
    const [isDeleting, setIsDeleting] = useState(false)
    const [done, setDone] = useState(false)

    const segmentsList = useMemo(() => texts.map((t) => splitGraphemes(t)), [texts])
    const currentSegments = segmentsList[textIndex] ?? []
    const fullText = texts[textIndex] ?? ''
    const displayText =
        reducedMotion || done
            ? fullText
            : currentSegments.slice(0, charIndex).join('')

    useEffect(() => {
        if (!startOnView || started || reducedMotion) return
        const node = containerRef.current
        if (!node || typeof IntersectionObserver === 'undefined') {
            const fallbackTimer = setTimeout(() => setStarted(true), 0)
            return () => clearTimeout(fallbackTimer)
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setStarted(true)
                    observer.disconnect()
                }
            },
            { threshold: 0.2 }
        )
        observer.observe(node)
        return () => observer.disconnect()
    }, [startOnView, started, reducedMotion])

    useEffect(() => {
        if (!started || reducedMotion || done || currentSegments.length === 0) return

        const isInitialTick = charIndex === 0 && !isDeleting && textIndex === 0
        const waitMs = isInitialTick && delay > 0 ? delay : isDeleting ? Math.max(20, speed / 2) : speed

        let deletePauseTimer: ReturnType<typeof setTimeout> | undefined
        const timer = setTimeout(() => {
            if (!isDeleting) {
                const next = charIndex + 1
                setCharIndex(next)
                if (next >= currentSegments.length) {
                    if (mode === 'once' && textIndex >= segmentsList.length - 1) {
                        setDone(true)
                    } else {
                        deletePauseTimer = setTimeout(() => setIsDeleting(true), 1400)
                    }
                }
            } else {
                const next = charIndex - 1
                setCharIndex(Math.max(0, next))
                if (next <= 0) {
                    setIsDeleting(false)
                    setTextIndex((prev) => (prev + 1) % segmentsList.length)
                }
            }
        }, waitMs)

        return () => {
            clearTimeout(timer)
            if (deletePauseTimer) clearTimeout(deletePauseTimer)
        }
    }, [started, reducedMotion, done, charIndex, isDeleting, textIndex, currentSegments.length, segmentsList.length, speed, delay, mode])

    const showCursor = cursor && !reducedMotion && !(mode === 'once' && done)

    return (
        <span ref={containerRef} className={`relative inline-block align-top ${className}`}>
            {/* Reserve final line height/width to prevent layout shift during typing */}
            <span className="invisible select-none" aria-hidden="true">
                {fullText}
            </span>
            <span className="sr-only">{fullText}</span>
            <span className="absolute inset-0 text-left" aria-hidden="true">
                {displayText}
                {showCursor && (
                    <span
                        className={`ml-1 inline-block h-[0.82em] w-[2.5px] translate-y-[0.06em] animate-pulse rounded-full align-baseline ${cursorClassName}`}
                    />
                )}
            </span>
        </span>
    )
}