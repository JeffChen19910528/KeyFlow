export type CharState = 'correct' | 'incorrect' | 'pending'

/** Real-time character comparison of typed input against target. */
export function compareText(target: string, typed: string): CharState[] {
  const chars = Array.from(target)
  const t = Array.from(typed)
  return chars.map((c, i) => (i >= t.length ? 'pending' : t[i] === c ? 'correct' : 'incorrect'))
}

export interface Tally {
  correct: number
  incorrect: number
  extra: number
  complete: boolean
  errors: Record<string, number>
}

export function tally(target: string, typed: string): Tally {
  const states = compareText(target, typed)
  const tc = Array.from(target)
  const errors: Record<string, number> = {}
  let correct = 0
  let incorrect = 0
  states.forEach((s, i) => {
    if (s === 'correct') correct++
    else if (s === 'incorrect') {
      incorrect++
      errors[tc[i]] = (errors[tc[i]] ?? 0) + 1
    }
  })
  const extra = Math.max(0, Array.from(typed).length - tc.length)
  return { correct, incorrect, extra, complete: Array.from(typed).length >= tc.length, errors }
}

export function normalize(s: string): string {
  return s.normalize('NFC').replace(/\s+/g, '').replace(/[，。！？、,.!?]/g, '')
}

/** Exact match after normalization; used for IME committed text. */
export function matchesTarget(target: string, committed: string): boolean {
  return normalize(committed) === normalize(target)
}
