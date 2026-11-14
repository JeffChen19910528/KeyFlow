import type { Lesson, Level, Method } from '../engine/types'
import { ENGLISH_LESSONS } from './english'
import { ZHUYIN_IME_LESSONS, ZHUYIN_LESSONS } from './zhuyin'
import { PINYIN_IME_LESSONS, PINYIN_LESSONS } from './pinyin'

/** Ordered learning path lessons (unlock sequentially). */
export const PATH_LESSONS: Record<Method, Lesson[]> = {
  english: ENGLISH_LESSONS,
  zhuyin: ZHUYIN_LESSONS,
  pinyin: PINYIN_LESSONS,
}

/** System-IME lessons (always available; they depend on the learner's OS IME). */
export const IME_LESSONS: Record<Exclude<Method, 'english'>, Lesson[]> = {
  zhuyin: ZHUYIN_IME_LESSONS,
  pinyin: PINYIN_IME_LESSONS,
}

/** Ordered learning-path lesson ids per method (what analytics counts progress against). */
export const LESSON_IDS: Record<Method, string[]> = {
  english: ENGLISH_LESSONS.map((l) => l.id),
  zhuyin: ZHUYIN_LESSONS.map((l) => l.id),
  pinyin: PINYIN_LESSONS.map((l) => l.id),
}

export const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced']
export const METHODS: Method[] = ['english', 'zhuyin', 'pinyin']

export const ALL_LESSONS: Lesson[] = [
  ...ENGLISH_LESSONS, ...ZHUYIN_LESSONS, ...PINYIN_LESSONS, ...ZHUYIN_IME_LESSONS, ...PINYIN_IME_LESSONS,
]

export function getLesson(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id)
}

export function isPathLesson(id: string): boolean {
  return METHODS.some((m) => PATH_LESSONS[m].some((l) => l.id === id))
}

/** A path lesson is unlocked when it is first, or the previous one is completed. */
export function isUnlocked(lesson: Lesson, completed: Set<string>): boolean {
  if (!isPathLesson(lesson.id)) return true
  const list = PATH_LESSONS[lesson.method]
  const i = list.findIndex((l) => l.id === lesson.id)
  return i <= 0 || completed.has(list[i - 1].id)
}

export function lessonsByLevel(method: Method, level: Level): Lesson[] {
  return PATH_LESSONS[method].filter((l) => l.level === level)
}
