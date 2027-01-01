import {
  useRef, useState, type CompositionEvent, type FormEvent, type KeyboardEvent as RKeyboardEvent,
} from 'react'
import { charsOf } from '../../engine/session'
import { createImeState, reduceIme } from '../../engine/ime'
import type { PressedKeys } from './usePressedKeys'
import type { PracticeSession } from './usePracticeSession'

/**
 * System IME practice: only committed text is compared with the target.
 * compositionend and input can both report the same commit, so identical values are processed once.
 */
export function useImeInput({ session, exercise, actions }: PracticeSession, keys: PressedKeys) {
  const inputRef = useRef<HTMLInputElement>(null)
  const composing = useRef(false)
  const processed = useRef('')
  const [ime, setIme] = useState(createImeState)

  const targetLength = charsOf(exercise.target).length

  const evaluate = (value: string, force: boolean) => {
    if (composing.current || session.finished) return
    const len = Array.from(value).length
    if (len === 0 || (!force && len < targetLength)) return
    if (processed.current === value) return
    processed.current = value
    actions.submit(value)
    setTimeout(() => {
      if (inputRef.current) inputRef.current.value = ''
      processed.current = ''
      setIme((p) => ({ ...p, committed: '' }))
    }, 0)
  }

  const handlers = {
    onCompositionStart: () => {
      composing.current = true
      setIme((p) => reduceIme(p, { type: 'compositionstart' }))
    },
    onCompositionUpdate: (e: CompositionEvent<HTMLInputElement>) =>
      setIme((p) => reduceIme(p, { type: 'compositionupdate', data: e.data })),
    onCompositionEnd: (e: CompositionEvent<HTMLInputElement>) => {
      composing.current = false
      setIme((p) => reduceIme(p, { type: 'compositionend', data: e.data }))
      evaluate(e.currentTarget.value, false)
    },
    onInput: (e: FormEvent<HTMLInputElement>) => {
      const native = e.nativeEvent as InputEvent
      const value = e.currentTarget.value
      setIme((p) => reduceIme(p, { type: 'input', isComposing: native.isComposing, value }))
      if (!native.isComposing) evaluate(value, false)
    },
    onKeyDown: (e: RKeyboardEvent<HTMLInputElement>) => {
      keys.down(e.code)
      if (e.key === 'Enter' && !e.nativeEvent.isComposing) evaluate(e.currentTarget.value, true)
    },
    onKeyUp: (e: RKeyboardEvent<HTMLInputElement>) => keys.up(e.code),
  }

  return { inputRef, ime, handlers }
}
