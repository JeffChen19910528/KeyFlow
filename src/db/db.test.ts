import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_PREFS, db, getProgress, getSessions, loadPrefs, resetAll, saveSession, savePref } from './db'
import { computeAnalytics } from './analytics'
import { LESSON_IDS } from '../data'
import type { SessionResult } from '../engine/types'

const mk = (over: Partial<SessionResult> = {}): SessionResult => ({
  lessonId: 'en-b1', method: 'english', mode: 'simulated', startedAt: Date.now(), durationMs: 60000,
  wpm: 20, accuracy: 95, totalTyped: 100, correctChars: 95, errors: { a: 3, s: 2 }, passed: true, ...over,
})

beforeEach(async () => {
  await resetAll(true)
})

describe('persistence', () => {
  it('stores sessions and lesson progress', async () => {
    await saveSession(mk())
    await saveSession(mk({ accuracy: 80, wpm: 30, passed: false }))
    expect(await getSessions()).toHaveLength(2)
    const [p] = await getProgress()
    expect(p).toMatchObject({ lessonId: 'en-b1', completed: true, attempts: 2, bestAccuracy: 95, bestWpm: 30 })
  })
  it('does not un-complete a lesson after a failed retry', async () => {
    await saveSession(mk())
    await saveSession(mk({ passed: false }))
    expect((await getProgress())[0].completed).toBe(true)
  })
  it('persists preferences across a reopened database connection', async () => {
    expect(await loadPrefs()).toEqual(DEFAULT_PREFS)
    await savePref('theme', 'dark')
    await savePref('dailyGoalMin', 25)
    db.close()
    await db.open()
    expect(await loadPrefs()).toMatchObject({ theme: 'dark', dailyGoalMin: 25 })
  })
  it('resets all data', async () => {
    await saveSession(mk())
    await savePref('theme', 'dark')
    await resetAll(true)
    expect(await getSessions()).toHaveLength(0)
    expect(await getProgress()).toHaveLength(0)
    expect(await loadPrefs()).toEqual(DEFAULT_PREFS)
  })
})

describe('analytics', () => {
  it('reports an empty state with no history', () => {
    const a = computeAnalytics([], [], LESSON_IDS)
    expect(a.empty).toBe(true)
    expect(a.avgWpm).toBe(0)
    expect(a.daily).toEqual([])
  })
  it('derives statistics from real sessions', async () => {
    await saveSession(mk({ wpm: 20, accuracy: 90 }))
    await saveSession(mk({ wpm: 40, accuracy: 100, durationMs: 120000 }))
    const a = computeAnalytics(await getSessions(), await getProgress(), LESSON_IDS)
    expect(a).toMatchObject({ empty: false, sessions: 2, totalMinutes: 3, avgWpm: 30, avgAccuracy: 95, completedLessons: 1 })
    expect(a.topErrors[0]).toEqual({ key: 'a', count: 6 })
    expect(a.speed.map((s) => s.wpm)).toEqual([20, 40])
    expect(a.progressByMethod.find((p) => p.method === 'english')?.completed).toBe(1)
  })
})
