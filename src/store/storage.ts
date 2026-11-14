import type { SessionResult } from '../engine/types'
import type { LessonProgress, Preferences } from '../domain/models'
import { getProgress, getSessions, loadPrefs, resetAll, savePref, saveSession } from '../db/db'

/**
 * The persistence port the store depends on. The store never imports Dexie; production wires in
 * `dexieStorage`, tests (or another backend) can pass any object implementing this interface.
 */
export interface AppStorage {
  loadPrefs(): Promise<Preferences>
  savePref<K extends keyof Preferences>(key: K, value: Preferences[K]): Promise<void>
  getSessions(): Promise<SessionResult[]>
  getProgress(): Promise<LessonProgress[]>
  saveSession(result: SessionResult): Promise<unknown>
  resetAll(includePrefs?: boolean): Promise<void>
}

export const dexieStorage: AppStorage = { loadPrefs, savePref, getSessions, getProgress, saveSession, resetAll }
