import { useEffect, useState } from 'react'

/**
 * Ticks while a session is running and reports when a timed test runs out.
 * `onTimeUp` receives the exact moment the limit was reached so the recorded duration is the limit,
 * not whenever the interval happened to fire.
 */
export function useSessionClock(
  startedAt: number | null,
  finished: boolean,
  timeLimitSec: number | undefined,
  onTimeUp: (endAt: number) => void,
): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (startedAt === null || finished) return
    const timer = setInterval(() => {
      const n = Date.now()
      setNow(n)
      if (timeLimitSec && n - startedAt >= timeLimitSec * 1000) onTimeUp(startedAt + timeLimitSec * 1000)
    }, 250)
    return () => clearInterval(timer)
  }, [startedAt, finished, timeLimitSec, onTimeUp])

  return now
}
