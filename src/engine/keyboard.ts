/**
 * Keyboard event engine. Pure reducer fed with KeyboardEvent-like objects;
 * attachKeyboard binds it to one DOM element (never global / OS-wide).
 */
export interface KeyInfo {
  code: string
  key: string
}

export interface KeyEventRecord extends KeyInfo {
  id: number
  type: 'keydown' | 'keyup'
  time: number
  repeat: boolean
  composing: boolean
  modifiers: string[]
}

export interface MonitorState {
  active: Set<string> // physical codes currently held
  history: KeyEventRecord[]
  modifiers: { shift: boolean; ctrl: boolean; alt: boolean; meta: boolean }
  lastKey: KeyInfo | null
}

export const MODIFIER_CODES = new Set([
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'CapsLock',
])

const MAX_HISTORY = 50

export function createState(): MonitorState {
  return {
    active: new Set(),
    history: [],
    modifiers: { shift: false, ctrl: false, alt: false, meta: false },
    lastKey: null,
  }
}

type ModFlags = Pick<KeyboardEvent, 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>

export function activeModifiers(e: ModFlags): string[] {
  const m: string[] = []
  if (e.ctrlKey) m.push('Ctrl')
  if (e.altKey) m.push('Alt')
  if (e.shiftKey) m.push('Shift')
  if (e.metaKey) m.push('Meta')
  return m
}

let seq = 0

export type KeyEventLike = ModFlags &
  Pick<KeyboardEvent, 'type' | 'code' | 'key' | 'repeat' | 'isComposing'>

/** Returns a new state. Auto-repeat keydowns only keep the key active (no duplicate history). */
export function reduceKeyEvent(state: MonitorState, e: KeyEventLike, now = Date.now()): MonitorState {
  if (e.type !== 'keydown' && e.type !== 'keyup') return state
  const active = new Set(state.active)
  if (e.type === 'keydown') active.add(e.code)
  else active.delete(e.code)

  const modifiers = { shift: e.shiftKey, ctrl: e.ctrlKey, alt: e.altKey, meta: e.metaKey }
  if (e.type === 'keydown' && e.repeat) return { ...state, active, modifiers }

  const rec: KeyEventRecord = {
    id: ++seq,
    type: e.type,
    time: now,
    code: e.code,
    key: e.key,
    repeat: e.repeat,
    composing: e.isComposing,
    modifiers: activeModifiers(e),
  }
  return {
    active,
    modifiers,
    history: [rec, ...state.history].slice(0, MAX_HISTORY),
    lastKey: { code: e.code, key: e.key },
  }
}

/** Fields whose input must never be observed: passwords and anything opted out. */
export function isSensitiveTarget(el: EventTarget | null): boolean {
  if (!el || !(el as HTMLElement).tagName) return false
  const node = el as HTMLElement
  if (node.tagName === 'INPUT' && (node as HTMLInputElement).type === 'password') return true
  if (node.closest?.('[data-keyflow-ignore]')) return true
  const ac = node.getAttribute?.('autocomplete') ?? ''
  return /password|cc-|one-time-code/.test(ac)
}

/** Bind to a specific element (focus-scoped). Returns detach for cleanup. */
export function attachKeyboard(target: HTMLElement, onEvent: (e: KeyboardEvent) => void): { detach: () => void } {
  const handler = (e: Event) => {
    if (isSensitiveTarget(e.target)) return
    onEvent(e as KeyboardEvent)
  }
  target.addEventListener('keydown', handler)
  target.addEventListener('keyup', handler)
  return {
    detach: () => {
      target.removeEventListener('keydown', handler)
      target.removeEventListener('keyup', handler)
    },
  }
}
