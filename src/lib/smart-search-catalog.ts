import { COURSES, getCourseImage, getCourseTrack, type CourseTrack } from '@/lib/courses-catalog'

export type SearchableItem = {
  id: string
  type: 'course' | 'chapter'
  courseSlug: string
  courseTitle: string
  chapterTitle?: string
  track: CourseTrack
  badge: string
  image: string
  summary: string
  lessons: string[]
  embeddingText: string
}

/**
 * Builds the flat catalog of courses and chapters used for server-side
 * semantic and multimodal embedding similarity search with gemini-embedding-2.
 */
export function buildSearchableCatalog(): SearchableItem[] {
  const items: SearchableItem[] = []

  for (const course of COURSES) {
    const track = getCourseTrack(course.slug)
    const image = getCourseImage(course.slug)
    const allLessons = course.chapters.flatMap((ch) => ch.lessons.map((l) => l.title))

    items.push({
      id: `course:${course.slug}`,
      type: 'course',
      courseSlug: course.slug,
      courseTitle: course.titleBn,
      track,
      badge: course.badge,
      image,
      summary: course.summary,
      lessons: allLessons.slice(0, 6),
      embeddingText: [
        `Course: ${course.titleBn} (${course.titleEn})`,
        `Category: ${course.badge} · ${course.type}`,
        `Summary: ${course.summary}`,
        `Description: ${course.description.join(' ')}`,
        `Features: ${course.features.join(', ')}`,
        `Chapters: ${course.chapters.map((ch) => `${ch.title}: ${ch.lessons.map((l) => l.title).join(', ')}`).join(' | ')}`,
      ].join('\n'),
    })

    for (const chapter of course.chapters) {
      const lessonTitles = chapter.lessons.map((l) => l.title)
      items.push({
        id: `chapter:${course.slug}:${chapter.id}`,
        type: 'chapter',
        courseSlug: course.slug,
        courseTitle: course.titleBn,
        chapterTitle: chapter.title,
        track,
        badge: course.badge,
        image,
        summary: `${course.titleBn} — ${chapter.title}: ${lessonTitles.join(', ')}`,
        lessons: lessonTitles,
        embeddingText: [
          `Chapter: ${chapter.title}`,
          `Course: ${course.titleBn} (${course.titleEn})`,
          `Category: ${course.badge}`,
          `Lessons: ${lessonTitles.join(', ')}`,
          `Context: ${course.summary}`,
        ].join('\n'),
      })
    }
  }

  return items
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length)
  if (len === 0) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < len; i += 1) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  if (denom === 0) return 0
  return dot / denom
}
