import { useCallback, useRef, useState, type Dispatch, type KeyboardEvent as RKeyboardEvent, type SetStateAction } from 'react'
import type { Exercise, Method } from '../../engine/types'
import { backspace, charsOf, cpLength, typeChar, type SessionState } from '../../engine/session'
import { charFromKey } from '../../engine/inputMethod'
import type { PressedKeys } from './usePressedKeys'

interface Options {
  method: Method
  exercises: Exercise[]
  session: SessionState
  setSession: Dispatch<SetStateAction<SessionState>>
  keys: PressedKeys
}

/** Keyboard handling for simulated practice (one typed character at a time). */
export function useSimulatedInput({ method, exercises, session, setSession, keys }: Options) {
  const areaRef = useRef<HTMLDivElement>(null)
  const [wrong, setWrong] = useState<string | null>(null)

  const flashWrong = useCallback((code: string) => {
    setWrong(code)
    setTimeout(() => setWrong((w) => (w === code ? null : w)), 250)
  }, [])

  const onKeyDown = (e: RKeyboardEvent<HTMLDivElement>) => {
    keys.down(e.code)
    if (session.finished || e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return
    if (e.key === 'Backspace') {
      e.preventDefault()
      setSession(backspace)
      return
    }
    const ch = charFromKey(method, e)
    if (!ch) return
    e.preventDefault()
    if (e.repeat) return // duplicate prevention: ignore auto-repeat
    const target = charsOf(exercises[Math.min(session.index, exercises.length - 1)].target)
    if (ch !== target[cpLength(session.typed)]) flashWrong(e.code)
    setSession((p) => typeChar(p, exercises, ch))
  }

  return {
    areaRef,
    wrong,
    handlers: { onKeyDown, onKeyUp: (e: RKeyboardEvent<HTMLDivElement>) => keys.up(e.code), onBlur: keys.clear },
  }
}
