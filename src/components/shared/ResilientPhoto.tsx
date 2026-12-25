'use client'

import { useState } from 'react'
import { BookOpen } from 'lucide-react'

type ResilientPhotoProps = {
  src: string
  alt: string
  className?: string
  fallbackTitle: string
}

export default function ResilientPhoto({
  src,
  alt,
  className,
  fallbackTitle,
}: ResilientPhotoProps) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-stone-100 to-emerald-100/60 p-6 text-center text-emerald-900 ${className ?? ''}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="mb-2 h-8 w-8 text-emerald-700/70" strokeWidth={1.5} />
        <span className="text-sm font-medium">{fallbackTitle}</span>
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}
