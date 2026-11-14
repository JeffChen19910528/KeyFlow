/** Standard WPM: 5 characters = 1 word. */
export function calcWpm(correctChars: number, durationMs: number): number {
  if (durationMs <= 0 || correctChars <= 0) return 0
  const minutes = durationMs / 60000
  return Math.round((correctChars / 5 / minutes) * 10) / 10
}

/** Accuracy = correct keystrokes / total keystrokes, in percent (0-100). */
export function calcAccuracy(correct: number, total: number): number {
  if (total <= 0) return 100
  return Math.round((correct / total) * 1000) / 10
}
