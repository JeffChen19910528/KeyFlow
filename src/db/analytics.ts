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

const round1 = (n: number) => Math.round(n * 10) / 10

/** All numbers derive from real stored sessions; nothing is generated. */
export function computeAnalytics(sessions: SessionResult[], progress: LessonProgress[], catalog: LessonCatalog): Analytics {
  const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.lessonId))
  const progressByMethod = (['english', 'zhuyin', 'pinyin'] as Method[]).map((method) => {
    const list = catalog[method]
    const completed = list.filter((id) => completedIds.has(id)).length
    return { method, completed, total: list.length, percent: Math.round((completed / list.length) * 100) }
  })

  const scored = sessions.filter((s) => s.totalTyped > 0)
  const totalMs = sessions.reduce((a, s) => a + s.durationMs, 0)
  const avg = (f: (s: SessionResult) => number) => (scored.length ? round1(scored.reduce((a, s) => a + f(s), 0) / scored.length) : 0)

  const byDay = new Map<string, number>()
  sessions.forEach((s) => byDay.set(dayKey(s.startedAt), (byDay.get(dayKey(s.startedAt)) ?? 0) + s.durationMs))
  const daily = [...byDay.entries()].sort().map(([date, ms]) => ({ date, minutes: round1(ms / 60000) }))

  const errs: Record<string, number> = {}
  sessions.forEach((s) => Object.entries(s.errors).forEach(([k, c]) => (errs[k] = (errs[k] ?? 0) + c)))
  const topErrors = Object.entries(errs).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([key, count]) => ({ key, count }))

  return {
    empty: sessions.length === 0,
    totalMinutes: round1(totalMs / 60000),
    sessions: sessions.length,
    completedLessons: completedIds.size,
    avgWpm: avg((s) => s.wpm),
    avgAccuracy: avg((s) => s.accuracy),
    daily,
    speed: scored.map((s, i) => ({ n: i + 1, label: `#${i + 1}`, wpm: s.wpm })),
    accuracy: scored.map((s, i) => ({ n: i + 1, label: `#${i + 1}`, accuracy: s.accuracy })),
    topErrors,
    progressByMethod,
  }
}
