import { create } from 'zustand'
import type { SessionResult } from '../engine/types'
import { normalizeLanguage } from '../i18n/languages'
import { DEFAULT_PREFS, MAX_SESSIONS, type LessonProgress, type Preferences } from '../domain/models'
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
        // Incremental update: only the (lesson-count-sized) progress table is re-read; the session list is
        // extended in memory instead of reloading the whole history from IndexedDB after every session.
        const progress = await storage.getProgress()
        const sessions = insertSorted(get().sessions, r)
        set({ sessions: sessions.length > MAX_SESSIONS ? sessions.slice(-MAX_SESSIONS) : sessions, progress, error: null })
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

/** Insert keeping startedAt order. Sessions normally arrive in order, so this is O(1) amortized plus the copy. */
function insertSorted(list: SessionResult[], r: SessionResult): SessionResult[] {
  const last = list[list.length - 1]
  if (!last || last.startedAt <= r.startedAt) return [...list, r]
  let i = list.length
  while (i > 0 && list[i - 1].startedAt > r.startedAt) i--
  return [...list.slice(0, i), r, ...list.slice(i)]
}

export const useApp = createAppStore(dexieStorage)

export const completedSet = (progress: LessonProgress[]) =>
  new Set(progress.filter((p) => p.completed).map((p) => p.lessonId))
