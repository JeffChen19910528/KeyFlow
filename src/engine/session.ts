import type { Exercise, Method, PracticeMode, SessionResult } from './types'
import { calcAccuracy, calcWpm } from './scoring'

export interface SessionState {
  index: number // current exercise
  typed: string // typed text for current exercise
  total: number // total keystrokes / compared chars
  correct: number
  errors: Record<string, number>
  startedAt: number | null
  endedAt: number | null
  finished: boolean
  lastMismatch: string | null // IME mode: last committed text that did not match
}

export function createSession(): SessionState {
  return {
    index: 0, typed: '', total: 0, correct: 0, errors: {},
    startedAt: null, endedAt: null, finished: false, lastMismatch: null,
  }
}

/** Code-point split of exercise targets, cached: typeChar runs on every keystroke and targets never change. */
const CHARS_CACHE = new Map<string, string[]>()
export function charsOf(text: string): string[] {
  let chars = CHARS_CACHE.get(text)
  if (!chars) {
    if (CHARS_CACHE.size >= 512) CHARS_CACHE.clear()
    chars = Array.from(text)
    CHARS_CACHE.set(text, chars)
  }
  return chars
}

/** Number of code points, without allocating an array. */
export function cpLength(text: string): number {
  let n = 0
  for (const _ of text) n++ // eslint-disable-line @typescript-eslint/no-unused-vars
  return n
}

function advance(s: SessionState, exercises: Exercise[], now: number): SessionState {
  const next = s.index + 1
  if (next >= exercises.length) return { ...s, typed: '', index: s.index, finished: true, endedAt: now }
  return { ...s, index: next, typed: '' }
}

/** Simulated practice: one typed symbol/char at a time. */
export function typeChar(s: SessionState, exercises: Exercise[], ch: string, now = Date.now()): SessionState {
  if (s.finished) return s
  const target = charsOf(exercises[s.index].target)
  const typedLen = cpLength(s.typed)
  const expected = target[typedLen]
  const ok = ch === expected
  const errors = ok ? s.errors : { ...s.errors, [expected]: (s.errors[expected] ?? 0) + 1 }
  const typed = s.typed + ch
  const base: SessionState = {
    ...s,
    typed,
    total: s.total + 1,
    correct: s.correct + (ok ? 1 : 0),
    errors,
    startedAt: s.startedAt ?? now,
    lastMismatch: null,
  }
  if (typedLen + 1 >= target.length) return advance(base, exercises, now)
  return base
}

/** End the session now (timed tests, or learner finishing early). */
export function finishSession(s: SessionState, now = Date.now()): SessionState {
  if (s.finished) return s
  return { ...s, finished: true, endedAt: now }
}

export function backspace(s: SessionState): SessionState {
  if (s.finished || !s.typed) return s
  return { ...s, typed: Array.from(s.typed).slice(0, -1).join('') }
}

/**
 * System IME practice: compare committed text with the target.
 * Only a full match advances; a mismatch is scored position-by-position and the learner retries.
 */
export function submitCommitted(s: SessionState, exercises: Exercise[], committed: string, now = Date.now()): SessionState {
  if (s.finished) return s
  const target = charsOf(exercises[s.index].target)
  const got = Array.from(committed)
  let correct = 0
  const errors = { ...s.errors }
  target.forEach((c, i) => {
    if (got[i] === c) correct++
    else errors[c] = (errors[c] ?? 0) + 1
  })
  const total = Math.max(target.length, got.length)
  const base: SessionState = {
    ...s,
    total: s.total + total,
    correct: s.correct + correct,
    errors,
    startedAt: s.startedAt ?? now,
    typed: committed,
  }
  if (correct === target.length && got.length === target.length) return advance({ ...base, lastMismatch: null }, exercises, now)
  return { ...base, lastMismatch: committed }
}

export function buildResult(
  s: SessionState,
  opts: { lessonId: string | null; method: Method; mode: PracticeMode | 'test'; requiredAccuracy: number },
  now = Date.now(),
): SessionResult {
  const start = s.startedAt ?? now
  const end = s.endedAt ?? now
  const durationMs = Math.max(0, end - start)
  const accuracy = calcAccuracy(s.correct, s.total)
  return {
    lessonId: opts.lessonId,
    method: opts.method,
    mode: opts.mode,
    startedAt: start,
    durationMs,
    wpm: calcWpm(s.correct, durationMs),
    accuracy,
    totalTyped: s.total,
    correctChars: s.correct,
    errors: s.errors,
    passed: s.finished && accuracy >= opts.requiredAccuracy,
  }
}
