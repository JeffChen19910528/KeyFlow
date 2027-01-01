import type { Method } from './types'
import { ZHUYIN_MAP, symbolToCode } from './zhuyin'

/**
 * Per-method knowledge of how a physical key maps to the character a practice exercise expects.
 * Each method is one entry in INPUT_METHODS, so neither the UI nor the helpers below branch on the method name.
 */
export interface KeyLike {
  code: string
  key: string
}

export interface InputMethod {
  /** The character a keystroke contributes to an exercise, or undefined if the key is ignored. */
  charFromKey(e: KeyLike): string | undefined
  /** Physical key codes to press for `ch`; empty if the method cannot produce it. */
  keyCodes(ch: string): string[]
  /** Alternate key-cap labels for the on-screen keyboard. */
  overlay?: Record<string, string>
  /** Whether the next-key hint should also name the physical key. */
  showKeyName: boolean
}

const SHIFTED_SYMBOLS = new Set('!#$():?"<>{}|~@%^&*_+')

const SYMBOL_CODES: Record<string, string> = {
  ';': 'Semicolon', ':': 'Semicolon', ',': 'Comma', '.': 'Period', '/': 'Slash', '?': 'Slash',
  '-': 'Minus', '(': 'Digit9', ')': 'Digit0', '!': 'Digit1', '#': 'Digit3', '$': 'Digit4', "'": 'Quote',
}

/** Map a typed US-QWERTY character to its physical key code. */
export function charToCode(ch: string): string | undefined {
  if (ch === ' ') return 'Space'
  const lower = ch.toLowerCase()
  if (/[a-z]/.test(lower)) return 'Key' + lower.toUpperCase()
  if (/[0-9]/.test(ch)) return 'Digit' + ch
  return SYMBOL_CODES[ch]
}

const single = (code: string | undefined): string[] => (code ? [code] : [])

export const INPUT_METHODS: Record<Method, InputMethod> = {
  english: {
    charFromKey: (e) => (e.key.length === 1 ? e.key : undefined),
    keyCodes: (ch) => {
      const codes = single(charToCode(ch))
      if (codes.length && (ch !== ch.toLowerCase() || SHIFTED_SYMBOLS.has(ch))) codes.push('ShiftLeft')
      return codes
    },
    showKeyName: false,
  },
  zhuyin: {
    charFromKey: (e) => ZHUYIN_MAP[e.code], // physical position, independent of the active keyboard layout
    keyCodes: (ch) => single(symbolToCode(ch)),
    overlay: ZHUYIN_MAP,
    showKeyName: true,
  },
  pinyin: {
    // pinyin targets contain no spaces
    charFromKey: (e) => (e.key.length === 1 && e.key !== ' ' ? e.key.toLowerCase() : undefined),
    keyCodes: (ch) => single(charToCode(ch)),
    showKeyName: false,
  },
}

export const charFromKey = (method: Method, e: KeyLike) => INPUT_METHODS[method].charFromKey(e)

/** Physical key codes the learner should press to produce `ch` (used to highlight the keyboard). */
export const nextKeyCodes = (method: Method, ch: string | undefined): string[] => (ch ? INPUT_METHODS[method].keyCodes(ch) : [])

export const keyOverlay = (method: Method) => INPUT_METHODS[method].overlay
