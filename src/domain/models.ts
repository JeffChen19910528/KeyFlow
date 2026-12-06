import type { SessionResult } from '../engine/types'
import { DEFAULT_LANGUAGE, normalizeLanguage, type LanguageCode } from '../i18n/languages'

/** Persisted domain models shared by the storage layer, the store and the UI. */

export interface LessonProgress {
  lessonId: string
  completed: boolean
  attempts: number
  bestAccuracy: number
  bestWpm: number
  completedAt: number | null
  lastPracticedAt: number
}

export interface Preferences {
  theme: 'light' | 'dark'
  showKeyboard: boolean
  showFingerGuide: boolean
  dailyGoalMin: number
  language: LanguageCode
}

export const DEFAULT_PREFS: Preferences = {
  theme: 'light',
  showKeyboard: true,
  showFingerGuide: true,
  dailyGoalMin: 10,
  language: DEFAULT_LANGUAGE,
}

/** Merge stored key/value rows over the defaults and repair invalid values. */
export function sanitizePrefs(stored: Record<string, unknown>): Preferences {
  const prefs = { ...DEFAULT_PREFS, ...stored } as Preferences
  return { ...prefs, language: normalizeLanguage(prefs.language) }
}

/** Retention cap: the session history is bounded so storage, startup load and analytics stay fast forever. */
export const MAX_SESSIONS = 5000

/** The one rule for folding a finished session into a lesson's progress (used by the DB and the store). */
export function nextProgress(prev: LessonProgress | undefined, result: SessionResult, now = Date.now()): LessonProgress {
  return {
    lessonId: result.lessonId as string,
    completed: (prev?.completed ?? false) || result.passed,
    attempts: (prev?.attempts ?? 0) + 1,
    bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, result.accuracy),
    bestWpm: Math.max(prev?.bestWpm ?? 0, result.wpm),
    completedAt: prev?.completedAt ?? (result.passed ? now : null),
    lastPracticedAt: now,
  }
}
