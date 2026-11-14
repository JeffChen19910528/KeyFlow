import type { Exercise, Lesson, Level } from '../engine/types'

/** Zhuyin target = the symbol sequence; prompt shows the characters/meaning. */
const E = (id: string, rows: [string, string, string?][]): Exercise[] =>
  rows.map(([prompt, target, hint], i) => ({ id: `${id}-${i + 1}`, prompt, target, hint }))

const L = (
  id: string, level: Level, title: string, description: string, instructions: string,
  requiredAccuracy: number, rows: [string, string, string?][],
): Lesson => ({ id, method: 'zhuyin', level, title, description, instructions, requiredAccuracy, exercises: E(id, rows) })

export const ZHUYIN_LESSONS: Lesson[] = [
  L('zy-b1', 'beginner', 'Initials ㄅ–ㄇ', 'Learn the first row of initials on the number and home rows', 'Look at the Taiwan Zhuyin keyboard and press the key that carries the symbol shown.', 85,
    [['ㄅ', 'ㄅ'], ['ㄆ', 'ㄆ'], ['ㄇ', 'ㄇ'], ['ㄈ', 'ㄈ'], ['ㄅㄆㄇㄈ', 'ㄅㄆㄇㄈ']]),
  L('zy-b2', 'beginner', 'Initials ㄉ–ㄌ', 'Dental initials', 'Each symbol has one fixed key. Say the sound as you type.', 85,
    [['ㄉ', 'ㄉ'], ['ㄊ', 'ㄊ'], ['ㄋ', 'ㄋ'], ['ㄌ', 'ㄌ'], ['ㄉㄊㄋㄌ', 'ㄉㄊㄋㄌ']]),
  L('zy-b3', 'beginner', 'Medials & Finals', 'ㄧ ㄨ ㄩ and ㄚ ㄛ ㄜ ㄝ', 'The medials ㄧㄨㄩ sit between an initial and a final.', 85,
    [['ㄧ', 'ㄧ'], ['ㄨ', 'ㄨ'], ['ㄩ', 'ㄩ'], ['ㄚ', 'ㄚ'], ['ㄛ', 'ㄛ'], ['ㄜ', 'ㄜ'], ['ㄝ', 'ㄝ']]),
  L('zy-b4', 'beginner', 'Tone Marks', 'Space = first tone; ˊ ˇ ˋ ˙', 'Tones are typed after the syllable. The first tone is the Space bar and is usually not shown in text.', 85,
    [['Second tone', 'ˊ'], ['Third tone', 'ˇ'], ['Fourth tone', 'ˋ'], ['Neutral tone', '˙'], ['First tone (Space)', 'ˉ']]),
  L('zy-i1', 'intermediate', 'Syllable Combinations', 'Initial + medial/final + tone', 'Type the complete syllable in order: initial, medial, final, tone.', 88,
    [['媽 mā', 'ㄇㄚˉ'], ['麻 má', 'ㄇㄚˊ'], ['馬 mǎ', 'ㄇㄚˇ'], ['罵 mà', 'ㄇㄚˋ'], ['你 nǐ', 'ㄋㄧˇ'], ['好 hǎo', 'ㄏㄠˇ']]),
  L('zy-i2', 'intermediate', 'Everyday Vocabulary', 'Common two-character words', 'Type each syllable with its tone.', 88,
    [['你好', 'ㄋㄧˇㄏㄠˇ'], ['謝謝', 'ㄒㄧㄝˋㄒㄧㄝ˙'], ['學習', 'ㄒㄩㄝˊㄒㄧˊ'], ['朋友', 'ㄆㄥˊㄧㄡˇ'], ['台灣', 'ㄊㄞˊㄨㄢ'], ['鍵盤', 'ㄐㄧㄢˋㄆㄢˊ']]),
  L('zy-i3', 'intermediate', 'Non-standard Finals', 'ㄓㄔㄕㄖ and ㄗㄘㄙ syllables', 'Syllables like ㄓ, ㄔ, ㄕ take no medial or final.', 88,
    [['知 zhī', 'ㄓ'], ['吃 chī', 'ㄔ'], ['是 shì', 'ㄕˋ'], ['日 rì', 'ㄖˋ'], ['字 zì', 'ㄗˋ'], ['四 sì', 'ㄙˋ']]),
  L('zy-a1', 'advanced', 'Short Phrases', 'Three- and four-character phrases', 'Keep a steady rhythm; tones are part of the answer.', 90,
    [['謝謝你', 'ㄒㄧㄝˋㄒㄧㄝ˙ㄋㄧˇ'], ['我愛台灣', 'ㄨㄛˇㄞˋㄊㄞˊㄨㄢ'], ['早安', 'ㄗㄠˇㄢ'], ['打字練習', 'ㄉㄚˇㄗˋㄌㄧㄢˋㄒㄧˊ']]),
  L('zy-a2', 'advanced', 'Sentence Practice', 'Complete sentences in Zhuyin', 'Take your time, accuracy matters.', 92,
    [['我喜歡學中文', 'ㄨㄛˇㄒㄧˇㄏㄨㄢ˙ㄒㄩㄝˊㄓㄨㄥㄨㄣˊ'], ['今天天氣很好', 'ㄐㄧㄣㄊㄧㄢㄊㄧㄢㄑㄧˋㄏㄣˇㄏㄠˇ'], ['請問洗手間在哪裡', 'ㄑㄧㄥˇㄨㄣˋㄒㄧˇㄕㄡˇㄐㄧㄢㄗㄞˋㄋㄚˇㄌㄧˇ']]),
]

/** Chinese sentences for System IME practice (committed text is compared to the target). */
export const ZHUYIN_IME_LESSONS: Lesson[] = [
  {
    id: 'zy-ime-1', method: 'zhuyin', level: 'beginner', title: 'IME: Single Characters',
    description: 'Use your OS Traditional Chinese (Zhuyin) IME', instructions: 'Switch to a Traditional Chinese Zhuyin IME, type the reading, choose the character, and commit.',
    requiredAccuracy: 90,
    exercises: ['你', '好', '我', '愛', '台', '灣'].map((c, i) => ({ id: `zy-ime-1-${i}`, prompt: c, target: c })),
  },
  {
    id: 'zy-ime-2', method: 'zhuyin', level: 'intermediate', title: 'IME: Words & Sentences',
    description: 'Commit whole words and sentences', instructions: 'Type the Zhuyin for each word using your IME and commit the candidate text.',
    requiredAccuracy: 90,
    exercises: ['你好', '謝謝', '學習中文', '今天天氣很好', '我喜歡打字'].map((c, i) => ({ id: `zy-ime-2-${i}`, prompt: c, target: c })),
  },
]
