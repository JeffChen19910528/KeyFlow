import type { Method } from './types'
import { ZHUYIN_MAP, symbolToCode } from './zhuyin'

/**
 * Per-method knowledge of how a physical key maps to the character a practice exercise expects.
 * Keeping it here means the UI never branches on `method === 'zhuyin'` to interpret keystrokes.
 */
export interface KeyLike {
  code: string
  key: string
}

const SHIFTED_SYMBOLS = '!#$():?"<>{}|~@%^&*_+'

/** Map a typed US-QWERTY character to its physical key code. */
export function charToCode(ch: string): string | undefined {
  if (ch === ' ') return 'Space'
  const lower = ch.toLowerCase()
  if (/[a-z]/.test(lower)) return 'Key' + lower.toUpperCase()
  if (/[0-9]/.test(ch)) return 'Digit' + ch
  const sym: Record<string, string> = {
    ';': 'Semicolon', ':': 'Semicolon', ',': 'Comma', '.': 'Period', '/': 'Slash', '?': 'Slash',
    '-': 'Minus', '(': 'Digit9', ')': 'Digit0', '!': 'Digit1', '#': 'Digit3', '$': 'Digit4', "'": 'Quote',
  }
  return sym[ch]
}

/** The character a keystroke contributes to an exercise, or undefined if the key is ignored. */
export function charFromKey(method: Method, e: KeyLike): string | undefined {
  switch (method) {
    case 'zhuyin':
      return ZHUYIN_MAP[e.code] // physical position, independent of the active keyboard layout
    case 'pinyin': {
      if (e.key.length !== 1 || e.key === ' ') return undefined // pinyin targets contain no spaces
      return e.key.toLowerCase()
    }
    default:
      return e.key.length === 1 ? e.key : undefined
  }
}

/** Physical key codes the learner should press to produce `ch` (used to highlight the keyboard). */
export function nextKeyCodes(method: Method, ch: string | undefined): string[] {
  if (!ch) return []
  const code = method === 'zhuyin' ? symbolToCode(ch) : charToCode(ch)
  if (!code) return []
  const needsShift = method === 'english' && (ch !== ch.toLowerCase() || SHIFTED_SYMBOLS.includes(ch))
  return needsShift ? [code, 'ShiftLeft'] : [code]
}

/** Alternate key-cap labels shown on the on-screen keyboard for a method. */
export function keyOverlay(method: Method): Record<string, string> | undefined {
  return method === 'zhuyin' ? ZHUYIN_MAP : undefined
}
