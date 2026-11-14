import { create } from 'zustand'
import type { SessionResult } from '../engine/types'
import { normalizeLanguage } from '../i18n/languages'
import { DEFAULT_PREFS, type LessonProgress, type Preferences } from '../domain/models'
import { dexieStorage, type AppStorage } from './storage'

export interface AppState {
  loaded: boolean
  error: string | null
  prefs: Preferences
  sessions: SessionResult[]
  progress: LessonProgress[]
  init: () => Promise<void>
  setPref: <K extends keyof Preferences>(key: K, value: Preferences[K]) => Promise<void>
  recordSession: (r: SessionResult) => Promise<void>
  reset: () => Promise<void>
}

const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback)

/** Store factory: all persistence goes through the injected `storage`. */
export function createAppStore(storage: AppStorage) {
  const refresh = async () => {
    const [sessions, progress] = await Promise.all([storage.getSessions(), storage.getProgress()])
    return { sessions, progress }
  }

  return create<AppState>((set, get) => ({
    loaded: false,
    error: null,
    prefs: DEFAULT_PREFS,
    sessions: [],
    progress: [],

    init: async () => {
      try {
        const [prefs, data] = await Promise.all([storage.loadPrefs(), refresh()])
        set({ prefs, ...data, loaded: true, error: null })
      } catch (e) {
        set({ loaded: true, error: message(e, 'Failed to open local database') })
      }
    },

    setPref: async (key, value) => {
      if (key === 'language') value = normalizeLanguage(value) as Preferences[typeof key]
      set({ prefs: { ...get().prefs, [key]: value } })
      try {
        await storage.savePref(key, value)
      } catch (e) {
        set({ error: message(e, 'Failed to save preference') })
      }
    },

    recordSession: async (r) => {
      try {
        await storage.saveSession(r)
        set({ ...(await refresh()), error: null })
      } catch (e) {
        set({ error: message(e, 'Failed to save session') })
      }
    },

    reset: async () => {
      // The interface language survives a data reset so the user is not switched mid-action.
      const language = get().prefs.language
      await storage.resetAll(true)
      await storage.savePref('language', language)
      set({ prefs: { ...DEFAULT_PREFS, language }, sessions: [], progress: [], error: null })
    },
  }))
}

export const useApp = createAppStore(dexieStorage)

export const completedSet = (progress: LessonProgress[]) =>
  new Set(progress.filter((p) => p.completed).map((p) => p.lessonId))
