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
