/** Single list of input methods, in display order. */
export const METHODS = ['english', 'zhuyin', 'pinyin'] as const
export type Method = (typeof METHODS)[number]
/** Methods that can also be practised through the operating system's IME. */
export type ImeMethod = Exclude<Method, 'english'>
export type Level = 'beginner' | 'intermediate' | 'advanced'
export type PracticeMode = 'simulated' | 'ime'

export interface Exercise {
  id: string
  prompt: string // what the learner sees (e.g. Chinese text)
  target: string // expected typed sequence (English text, zhuyin symbols, pinyin w/ tones)
  hint?: string
}

export interface Lesson {
  id: string
  method: Method
  level: Level
  title: string
  description: string
  instructions: string
  requiredAccuracy: number // percent
  timeLimitSec?: number // timed test: session ends when time is up
  exercises: Exercise[]
}

export interface SessionResult {
  id?: number
  lessonId: string | null
  method: Method
  mode: PracticeMode | 'test'
  startedAt: number
  durationMs: number
  wpm: number
  accuracy: number
  totalTyped: number
  correctChars: number
  errors: Record<string, number> // expected key/char -> mistake count
  passed: boolean
}
