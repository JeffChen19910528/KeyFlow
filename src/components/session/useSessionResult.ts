import { useEffect, useRef, useState } from 'react'
import type { Lesson, PracticeMode, SessionResult } from '../../engine/types'
import { buildResult, type SessionState } from '../../engine/session'

/**
 * Turns a finished session into a SessionResult exactly once and hands it to `onComplete`
 * (persistence is the caller's concern). The ref guard also survives React StrictMode re-runs.
 */
export function useSessionResult(
  session: SessionState,
  lesson: Lesson,
  mode: PracticeMode,
  onComplete: (result: SessionResult) => void,
): SessionResult | null {
  const [result, setResult] = useState<SessionResult | null>(null)
  const done = useRef(false)

  useEffect(() => {
    if (!session.finished || done.current) return
    done.current = true
    const r = buildResult(session, {
      lessonId: lesson.id,
      method: lesson.method,
      mode: lesson.timeLimitSec ? 'test' : mode,
      requiredAccuracy: lesson.requiredAccuracy,
    })
    setResult(r)
    onComplete(r)
  }, [session, lesson, mode, onComplete])

  return result
}
