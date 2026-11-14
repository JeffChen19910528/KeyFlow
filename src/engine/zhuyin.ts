/** Standard Taiwan (Dachen/ㄅㄆㄇ) Zhuyin keyboard layout, keyed by physical KeyboardEvent.code. */
export const ZHUYIN_MAP: Record<string, string> = {
  Digit1: 'ㄅ', Digit2: 'ㄉ', Digit3: 'ˇ', Digit4: 'ˋ', Digit5: 'ㄓ', Digit6: 'ˊ', Digit7: '˙',
  Digit8: 'ㄚ', Digit9: 'ㄞ', Digit0: 'ㄢ', Minus: 'ㄦ',
  KeyQ: 'ㄆ', KeyW: 'ㄊ', KeyE: 'ㄍ', KeyR: 'ㄐ', KeyT: 'ㄔ', KeyY: 'ㄗ', KeyU: 'ㄧ', KeyI: 'ㄛ', KeyO: 'ㄟ', KeyP: 'ㄣ',
  KeyA: 'ㄇ', KeyS: 'ㄋ', KeyD: 'ㄎ', KeyF: 'ㄑ', KeyG: 'ㄕ', KeyH: 'ㄘ', KeyJ: 'ㄨ', KeyK: 'ㄜ', KeyL: 'ㄠ', Semicolon: 'ㄤ',
  KeyZ: 'ㄈ', KeyX: 'ㄌ', KeyC: 'ㄏ', KeyV: 'ㄒ', KeyB: 'ㄖ', KeyN: 'ㄙ', KeyM: 'ㄩ', Comma: 'ㄝ', Period: 'ㄡ', Slash: 'ㄥ',
  Space: 'ˉ', // first tone
}

export const ZHUYIN_GROUPS = {
  initials: ['ㄅ', 'ㄆ', 'ㄇ', 'ㄈ', 'ㄉ', 'ㄊ', 'ㄋ', 'ㄌ', 'ㄍ', 'ㄎ', 'ㄏ', 'ㄐ', 'ㄑ', 'ㄒ', 'ㄓ', 'ㄔ', 'ㄕ', 'ㄖ', 'ㄗ', 'ㄘ', 'ㄙ'],
  medials: ['ㄧ', 'ㄨ', 'ㄩ'],
  finals: ['ㄚ', 'ㄛ', 'ㄜ', 'ㄝ', 'ㄞ', 'ㄟ', 'ㄠ', 'ㄡ', 'ㄢ', 'ㄣ', 'ㄤ', 'ㄥ', 'ㄦ'],
  tones: ['ˉ', 'ˊ', 'ˇ', 'ˋ', '˙'],
} as const

export const TONE_NAMES: Record<string, string> = {
  'ˉ': 'First tone (Space)', 'ˊ': 'Second tone', 'ˇ': 'Third tone', 'ˋ': 'Fourth tone', '˙': 'Neutral tone',
}

const SYMBOL_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(ZHUYIN_MAP).map(([code, sym]) => [sym, code]),
)

export function codeToSymbol(code: string, map: Record<string, string> = ZHUYIN_MAP): string | undefined {
  return map[code]
}

export function symbolToCode(sym: string): string | undefined {
  return SYMBOL_TO_CODE[sym]
}

export type ZhuyinCategory = 'initial' | 'medial' | 'final' | 'tone'

export function categoryOf(sym: string): ZhuyinCategory | undefined {
  if ((ZHUYIN_GROUPS.initials as readonly string[]).includes(sym)) return 'initial'
  if ((ZHUYIN_GROUPS.medials as readonly string[]).includes(sym)) return 'medial'
  if ((ZHUYIN_GROUPS.finals as readonly string[]).includes(sym)) return 'final'
  if ((ZHUYIN_GROUPS.tones as readonly string[]).includes(sym)) return 'tone'
  return undefined
}

/** Convert a physical key sequence into the zhuyin string it produces. Unmapped keys are skipped. */
export function keysToZhuyin(codes: string[], map: Record<string, string> = ZHUYIN_MAP): string {
  return codes.map((c) => map[c]).filter(Boolean).join('')
}

export interface ZhuyinCheck {
  correct: boolean
  mistakes: { index: number; expected: string; got: string }[]
}

/** Validate an entered zhuyin sequence against the expected answer. */
export function validateZhuyin(expected: string, entered: string): ZhuyinCheck {
  const e = Array.from(expected)
  const g = Array.from(entered)
  const mistakes: ZhuyinCheck['mistakes'] = []
  for (let i = 0; i < Math.max(e.length, g.length); i++) {
    if (e[i] !== g[i]) mistakes.push({ index: i, expected: e[i] ?? '', got: g[i] ?? '' })
  }
  return { correct: mistakes.length === 0, mistakes }
}
