import type { Method, SessionResult } from '../engine/types'
import type { LessonProgress } from '../domain/models'

/** Lesson ids per method, injected by the caller so analytics knows nothing about lesson content. */
export type LessonCatalog = Record<Method, readonly string[]>

export interface Analytics {
  empty: boolean
  totalMinutes: number
  sessions: number
  completedLessons: number
  avgWpm: number
  avgAccuracy: number
  daily: { date: string; minutes: number }[]
  speed: { n: number; label: string; wpm: number }[]
  accuracy: { n: number; label: string; accuracy: number }[]
  topErrors: { key: string; count: number }[]
  progressByMethod: { method: Method; completed: number; total: number; percent: number }[]
}

const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Charts stop being readable (and get slow to render) past a few hundred points; keep the most recent ones. */
export const MAX_CHART_POINTS = 200

const round1 = (n: number) => Math.round(n * 10) / 10

/** All numbers derive from real stored sessions; nothing is generated. */
export function computeAnalytics(sessions: SessionResult[], progress: LessonProgress[], catalog: LessonCatalog): Analytics {
  const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.lessonId))
  const progressByMethod = (['english', 'zhuyin', 'pinyin'] as Method[]).map((method) => {
    const list = catalog[method]
    const completed = list.filter((id) => completedIds.has(id)).length
    return { method, completed, total: list.length, percent: Math.round((completed / list.length) * 100) }
  })

  // One pass over the sessions (O(n)) for every aggregate.
  let totalMs = 0
  let scoredCount = 0
  let wpmSum = 0
  let accSum = 0
  const byDay = new Map<string, number>()
  const errs = new Map<string, number>()
  const scored: SessionResult[] = []
  for (const s of sessions) {
    totalMs += s.durationMs
    const day = dayKey(s.startedAt)
    byDay.set(day, (byDay.get(day) ?? 0) + s.durationMs)
    for (const k in s.errors) errs.set(k, (errs.get(k) ?? 0) + s.errors[k])
    if (s.totalTyped > 0) {
      scoredCount++
      wpmSum += s.wpm
      accSum += s.accuracy
      scored.push(s)
    }
  }
  const avg = (sum: number) => (scoredCount ? round1(sum / scoredCount) : 0)
  const daily = [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).slice(-MAX_CHART_POINTS).map(([date, ms]) => ({ date, minutes: round1(ms / 60000) }))
  const topErrors = [...errs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([key, count]) => ({ key, count }))
  const firstShown = Math.max(0, scored.length - MAX_CHART_POINTS)
  const recent = scored.slice(firstShown)

  return {
    empty: sessions.length === 0,
    totalMinutes: round1(totalMs / 60000),
    sessions: sessions.length,
    completedLessons: completedIds.size,
    avgWpm: avg(wpmSum),
    avgAccuracy: avg(accSum),
    daily,
    speed: recent.map((s, i) => ({ n: firstShown + i + 1, label: `#${firstShown + i + 1}`, wpm: s.wpm })),
    accuracy: recent.map((s, i) => ({ n: firstShown + i + 1, label: `#${firstShown + i + 1}`, accuracy: s.accuracy })),
    topErrors,
    progressByMethod,
  }
}
