import { describe, expect, it } from 'vitest'
import { createAppStore } from './app'
import type { AppStorage } from './storage'
import { DEFAULT_PREFS, sanitizePrefs, type LessonProgress, type Preferences } from '../domain/models'
import type { SessionResult } from '../engine/types'
import { computeAnalytics } from '../db/analytics'

/** In-memory AppStorage: the store works without Dexie/IndexedDB, which is the point of the port. */
function memoryStorage(opts: { failSave?: boolean } = {}): AppStorage & { prefs: Record<string, unknown> } {
  const prefs: Record<string, unknown> = {}
  let sessions: SessionResult[] = []
  let progress: LessonProgress[] = []
  return {
    prefs,
    loadPrefs: async () => sanitizePrefs(prefs),
    savePref: async (k, v) => { prefs[k] = v },
    getSessions: async () => sessions,
    getProgress: async () => progress,
    saveSession: async (r) => {
      if (opts.failSave) throw new Error('disk full')
      sessions = [...sessions, r]
      progress = [{ lessonId: r.lessonId ?? '', completed: r.passed, attempts: 1, bestAccuracy: r.accuracy, bestWpm: r.wpm, completedAt: null, lastPracticedAt: 0 }]
    },
    resetAll: async () => { sessions = []; progress = []; for (const k of Object.keys(prefs)) delete prefs[k] },
  }
}

const session: SessionResult = {
  lessonId: 'en-b1', method: 'english', mode: 'simulated', startedAt: 1, durationMs: 1000,
  wpm: 10, accuracy: 100, totalTyped: 5, correctChars: 5, errors: {}, passed: true,
}

describe('app store with an injected storage port', () => {
  it('loads preferences, sessions and progress through the port', async () => {
    const storage = memoryStorage()
    storage.prefs.theme = 'dark'
    const store = createAppStore(storage)
    await store.getState().init()
    expect(store.getState()).toMatchObject({ loaded: true, error: null, prefs: { ...DEFAULT_PREFS, theme: 'dark' } })
  })

  it('persists preference changes and repairs invalid languages', async () => {
    const storage = memoryStorage()
    const store = createAppStore(storage)
    await store.getState().setPref('dailyGoalMin', 42)
    await store.getState().setPref('language', 'bogus' as Preferences['language'])
    expect(storage.prefs).toMatchObject({ dailyGoalMin: 42, language: 'zh-TW' })
    expect(store.getState().prefs.language).toBe('zh-TW')
  })

  it('records sessions and refreshes derived state', async () => {
    const store = createAppStore(memoryStorage())
    await store.getState().recordSession(session)
    expect(store.getState().sessions).toHaveLength(1)
    expect(store.getState().progress[0]).toMatchObject({ lessonId: 'en-b1', completed: true })
  })

  it('surfaces storage failures as an error instead of throwing', async () => {
    const store = createAppStore(memoryStorage({ failSave: true }))
    await store.getState().recordSession(session)
    expect(store.getState().error).toBe('disk full')
  })

  it('reset clears practice data but keeps the chosen language', async () => {
    const storage = memoryStorage()
    const store = createAppStore(storage)
    await store.getState().setPref('language', 'en-US')
    await store.getState().setPref('theme', 'dark')
    await store.getState().recordSession(session)
    await store.getState().reset()
    expect(store.getState().sessions).toEqual([])
    expect(store.getState().prefs).toEqual({ ...DEFAULT_PREFS, language: 'en-US' })
    expect(storage.prefs).toEqual({ language: 'en-US' })
  })
})

describe('analytics catalog injection', () => {
  it('counts progress against whatever catalog the caller supplies', () => {
    const progress: LessonProgress[] = [{ lessonId: 'a', completed: true, attempts: 1, bestAccuracy: 1, bestWpm: 1, completedAt: 1, lastPracticedAt: 1 }]
    const a = computeAnalytics([], progress, { english: ['a', 'b', 'c', 'd'], zhuyin: ['x'], pinyin: ['y', 'z'] })
    expect(a.progressByMethod).toEqual([
      { method: 'english', completed: 1, total: 4, percent: 25 },
      { method: 'zhuyin', completed: 0, total: 1, percent: 0 },
      { method: 'pinyin', completed: 0, total: 2, percent: 0 },
    ])
  })
})
