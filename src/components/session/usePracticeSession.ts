import { useCallback, useMemo, useState } from 'react'
import type { Exercise } from '../../engine/types'
import { backspace, createSession, finishSession, submitCommitted, typeChar } from '../../engine/session'

/**
 * Owns the session state. Input hooks get named actions instead of the raw state setter,
 * so they do not need to know how a session is represented or advanced.
 */
export function usePracticeSession(exercises: Exercise[]) {
  const [session, setSession] = useState(createSession)

  const type = useCallback((ch: string) => setSession((p) => typeChar(p, exercises, ch)), [exercises])
  const submit = useCallback((text: string) => setSession((p) => submitCommitted(p, exercises, text)), [exercises])
  const erase = useCallback(() => setSession(backspace), [])
  const finish = useCallback((endAt: number) => setSession((p) => finishSession(p, endAt)), [])
  const actions = useMemo(() => ({ type, submit, erase, finish }), [type, submit, erase, finish])

  return { session, exercise: exercises[Math.min(session.index, exercises.length - 1)], actions }
}

export type PracticeSession = ReturnType<typeof usePracticeSession>
