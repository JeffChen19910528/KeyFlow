import { useCallback, useRef, useState, type KeyboardEvent as RKeyboardEvent } from 'react'
import type { Method } from '../../engine/types'
import { charsOf, cpLength } from '../../engine/session'
import { charFromKey } from '../../engine/inputMethod'
import type { PressedKeys } from './usePressedKeys'
import type { PracticeSession } from './usePracticeSession'

/** Keyboard handling for simulated practice (one typed character at a time). */
export function useSimulatedInput(method: Method, { session, exercise, actions }: PracticeSession, keys: PressedKeys) {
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
      actions.erase()
      return
    }
    const ch = charFromKey(method, e)
    if (!ch) return
    e.preventDefault()
    if (e.repeat) return // duplicate prevention: ignore auto-repeat
    if (ch !== charsOf(exercise.target)[cpLength(session.typed)]) flashWrong(e.code)
    actions.type(ch)
  }

  return {
    areaRef,
    wrong,
    handlers: { onKeyDown, onKeyUp: (e: RKeyboardEvent<HTMLDivElement>) => keys.up(e.code), onBlur: keys.clear },
  }
}
