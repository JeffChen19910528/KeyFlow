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

describe('retention and shared progress rule', () => {
  it('nextProgress folds a result into progress', async () => {
    const { nextProgress } = await import('../domain/models')
    const r = { lessonId: 'x', method: 'english', mode: 'simulated', startedAt: 1, durationMs: 1, wpm: 30, accuracy: 90, totalTyped: 1, correctChars: 1, errors: {}, passed: true } as const
    const a = nextProgress(undefined, r, 100)
    expect(a).toMatchObject({ attempts: 1, completed: true, completedAt: 100, bestWpm: 30 })
    expect(nextProgress(a, { ...r, wpm: 10, passed: false }, 200)).toMatchObject({ attempts: 2, completed: true, completedAt: 100, bestWpm: 30, lastPracticedAt: 200 })
  })

  it('keeps at most MAX_SESSIONS rows, dropping the oldest', async () => {
    const { MAX_SESSIONS } = await import('../domain/models')
    const base = { lessonId: null, method: 'english', mode: 'simulated', durationMs: 1, wpm: 1, accuracy: 100, totalTyped: 1, correctChars: 1, errors: {}, passed: false } as const
    await db.sessions.clear()
    await db.sessions.bulkAdd(Array.from({ length: MAX_SESSIONS }, (_, i) => ({ ...base, startedAt: i + 1 })))
    await saveSession({ ...base, startedAt: MAX_SESSIONS + 1 })
    expect(await db.sessions.count()).toBe(MAX_SESSIONS)
    const all = await getSessions()
    expect(all[0].startedAt).toBe(2)
    expect(all[all.length - 1].startedAt).toBe(MAX_SESSIONS + 1)
    await db.sessions.clear()
  })
})

describe('analytics scale', () => {
  it('stays exact for stats but bounds chart series on a large history', async () => {
    const { MAX_CHART_POINTS } = await import('./analytics')
    const N = 20000
    const sessions = Array.from({ length: N }, (_, i) => mk({ startedAt: 1_700_000_000_000 + i * 3_600_000, wpm: 40, accuracy: 90 }))
    const t = performance.now()
    const a = computeAnalytics(sessions, [], LESSON_IDS)
    const ms = performance.now() - t
    expect(a.sessions).toBe(N)
    expect(a.avgWpm).toBe(40)
    expect(a.speed).toHaveLength(MAX_CHART_POINTS)
    expect(a.speed[a.speed.length - 1].n).toBe(N)
    expect(a.daily.length).toBeLessThanOrEqual(MAX_CHART_POINTS)
    expect(ms).toBeLessThan(1000)
  })
})
