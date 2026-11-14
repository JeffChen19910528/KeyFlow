import { useRef, useState, type CompositionEvent, type FormEvent } from 'react'
import { createImeState, reduceIme } from '../../engine/ime'
import { isSensitiveTarget } from '../../engine/keyboard'

export interface TextEvent {
  id: number
  type: string
  data: string
}

const MAX_EVENTS = 30

/**
 * beforeinput / input / composition* logging, kept separate from physical key events so committed
 * text is never confused with keystrokes. Handlers are only provided while monitoring is active.
 */
export function useTextEvents(active: boolean) {
  const [events, setEvents] = useState<TextEvent[]>([])
  const [ime, setIme] = useState(createImeState)
  const seq = useRef(0)

  const log = (type: string, data: string) => setEvents((p) => [{ id: ++seq.current, type, data }, ...p].slice(0, MAX_EVENTS))

  const handlers = active
    ? {
        onBeforeInput: (e: FormEvent<HTMLTextAreaElement>) => {
          const n = e.nativeEvent as InputEvent
          log('beforeinput', `${n.inputType}${n.data ? ` “${n.data}”` : ''}`)
        },
        onInput: (e: FormEvent<HTMLTextAreaElement>) => {
          const n = e.nativeEvent as InputEvent
          if (isSensitiveTarget(e.currentTarget)) return
          setIme((p) => reduceIme(p, { type: 'input', isComposing: n.isComposing, value: e.currentTarget.value }))
          log('input', `${n.inputType}${n.isComposing ? ' (composing)' : ' (committed)'}`)
        },
        onCompositionStart: () => {
          setIme((p) => reduceIme(p, { type: 'compositionstart' }))
          log('compositionstart', '')
        },
        onCompositionUpdate: (e: CompositionEvent<HTMLTextAreaElement>) => {
          setIme((p) => reduceIme(p, { type: 'compositionupdate', data: e.data }))
          log('compositionupdate', e.data)
        },
        onCompositionEnd: (e: CompositionEvent<HTMLTextAreaElement>) => {
          setIme((p) => reduceIme(p, { type: 'compositionend', data: e.data }))
          log('compositionend', e.data)
        },
      }
    : {}

  return { events, ime, handlers, reset: () => { setEvents([]); setIme(createImeState()) } }
}
