export const PINYIN_INITIALS = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w']
export const PINYIN_FINALS = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er']
export const PINYIN_COMPOUND_FINALS = ['ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ueng', 'üe', 'üan', 'ün']

export const PINYIN_TONES = [
  { n: 1, mark: 'ˉ', name: 'First tone (high level)', example: 'mā' },
  { n: 2, mark: 'ˊ', name: 'Second tone (rising)', example: 'má' },
  { n: 3, mark: 'ˇ', name: 'Third tone (dip)', example: 'mǎ' },
  { n: 4, mark: 'ˋ', name: 'Fourth tone (falling)', example: 'mà' },
  { n: 5, mark: '', name: 'Neutral tone (light)', example: 'ma' },
]

const TONE_MARKS: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
}

/** Place the tone mark per standard rules: a/e first; "ou" -> o; otherwise the last vowel. */
export function applyTone(syllable: string, tone: number): string {
  const s = syllable.replace(/v/g, 'ü')
  if (tone < 1 || tone > 4) return s
  let idx = s.search(/[ae]/)
  if (idx < 0 && s.includes('ou')) idx = s.indexOf('o')
  if (idx < 0) {
    for (let i = s.length - 1; i >= 0; i--) {
      if (/[aeiouü]/.test(s[i])) { idx = i; break }
    }
  }
  if (idx < 0) return s
  return s.slice(0, idx) + TONE_MARKS[s[idx]][tone - 1] + s.slice(idx + 1)
}

/** "ni3hao3" -> "nǐhǎo". Digits 1-4 mark tones; 5 or 0 is neutral. */
export function numberedToMarked(input: string): string {
  return input
    .toLowerCase()
    .replace(/([a-züv]+)([0-5])?/g, (_m, syl: string, t?: string) => applyTone(syl, t ? Number(t) : 5))
}

export interface PinyinCheck {
  correct: boolean
  marked: string
  expectedMarked: string
}

/**
 * Validate a simulated Pinyin entry. Accepts tone numbers (ni3) or tone marks (nǐ),
 * ignores case, spaces and apostrophes, and treats v as ü.
 */
export function validatePinyin(expected: string, entered: string): PinyinCheck {
  const clean = (s: string) => s.replace(/[\s']/g, '')
  const marked = numberedToMarked(clean(entered)).normalize('NFC')
  const expectedMarked = numberedToMarked(clean(expected)).normalize('NFC')
  return { correct: marked === expectedMarked, marked, expectedMarked }
}
