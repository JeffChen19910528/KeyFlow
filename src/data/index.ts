import { METHODS, type ImeMethod, type Lesson, type Level, type Method, type PracticeMode } from '../engine/types'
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
export const IME_LESSONS: Record<ImeMethod, Lesson[]> = {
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
export { METHODS }

export const ALL_LESSONS: Lesson[] = [
  ...ENGLISH_LESSONS, ...ZHUYIN_LESSONS, ...PINYIN_LESSONS, ...ZHUYIN_IME_LESSONS, ...PINYIN_IME_LESSONS,
]

// Indexes built once at load: every lookup below is O(1) instead of scanning the lesson lists on each render.
const LESSON_BY_ID = new Map<string, Lesson>(ALL_LESSONS.map((l) => [l.id, l]))
/** For path lessons only: the id of the lesson that must be completed first (null for the first lesson). */
const PREREQUISITE = new Map<string, string | null>(
  METHODS.flatMap((m) => PATH_LESSONS[m].map((l, i) => [l.id, i === 0 ? null : PATH_LESSONS[m][i - 1].id] as const)),
)
const BY_LEVEL = new Map<string, Lesson[]>(
  METHODS.flatMap((m) => LEVELS.map((lv) => [`${m}:${lv}`, PATH_LESSONS[m].filter((l) => l.level === lv)] as const)),
)

export function getLesson(id: string): Lesson | undefined {
  return LESSON_BY_ID.get(id)
}

export function isPathLesson(id: string): boolean {
  return PREREQUISITE.has(id)
}

/** A path lesson is unlocked when it is first, or the previous one is completed. */
export function isUnlocked(lesson: Lesson, completed: Set<string>): boolean {
  const prerequisite = PREREQUISITE.get(lesson.id)
  return prerequisite === undefined || prerequisite === null || completed.has(prerequisite)
}

export function lessonsByLevel(method: Method, level: Level): Lesson[] {
  return BY_LEVEL.get(`${method}:${level}`) ?? []
}

export function hasSystemIme(method: Method): method is ImeMethod {
  return method in IME_LESSONS
}

/** The lesson list a practice page shows for a method and mode. */
export function lessonsFor(method: Method, mode: PracticeMode): Lesson[] {
  return mode === 'ime' && hasSystemIme(method) ? IME_LESSONS[method] : PATH_LESSONS[method]
}
