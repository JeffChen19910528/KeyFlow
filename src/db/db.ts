import Dexie, { type Table } from 'dexie'
import type { SessionResult } from '../engine/types'
import { DEFAULT_PREFS, MAX_SESSIONS, nextProgress, sanitizePrefs, type LessonProgress, type Preferences } from '../domain/models'

// Re-exported so existing imports of these from the storage layer keep working.
export { DEFAULT_PREFS }
export type { LessonProgress, Preferences }

export interface PrefRow {
  key: string
  value: unknown
}

class KeyFlowDB extends Dexie {
  sessions!: Table<SessionResult, number>
  progress!: Table<LessonProgress, string>
  prefs!: Table<PrefRow, string>

  constructor(name = 'keyflow') {
    super(name)
    this.version(1).stores({
      sessions: '++id, method, lessonId, startedAt',
      progress: 'lessonId, completed',
      prefs: 'key',
    })
  }
}

export const db = new KeyFlowDB()

/** Persist a finished session and update lesson progress. */
export async function saveSession(result: SessionResult): Promise<number> {
  return db.transaction('rw', db.sessions, db.progress, async () => {
    const id = await db.sessions.add({ ...result })
    if (result.lessonId) {
      await db.progress.put(nextProgress(await db.progress.get(result.lessonId), result))
    }
    // Keep history bounded: drop the oldest rows beyond the cap (index range delete, O(excess + log n)).
    const excess = (await db.sessions.count()) - MAX_SESSIONS
    if (excess > 0) await db.sessions.bulkDelete(await db.sessions.orderBy('startedAt').limit(excess).primaryKeys())
    return id as number
  })
}

export const getSessions = () => db.sessions.orderBy('startedAt').toArray()
export const getProgress = () => db.progress.toArray()

export async function loadPrefs(): Promise<Preferences> {
  const rows = await db.prefs.toArray()
  return sanitizePrefs(Object.fromEntries(rows.map((r) => [r.key, r.value])))
}

export async function savePref<K extends keyof Preferences>(key: K, value: Preferences[K]): Promise<void> {
  await db.prefs.put({ key, value })
}

/** User-controlled reset. Clears practice data; preferences are kept unless includePrefs. */
export async function resetAll(includePrefs = true): Promise<void> {
  await db.transaction('rw', db.sessions, db.progress, db.prefs, async () => {
    await db.sessions.clear()
    await db.progress.clear()
    if (includePrefs) await db.prefs.clear()
  })
}
