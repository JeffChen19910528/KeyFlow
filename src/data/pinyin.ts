import type { Exercise, Lesson, Level } from '../engine/types'

/**
 * Simulated Pinyin targets use tone numbers (v = ü) so any QWERTY keyboard can type them;
 * the UI shows the marked form via numberedToMarked().
 */
const E = (id: string, rows: [string, string, string?][]): Exercise[] =>
  rows.map(([prompt, target, hint], i) => ({ id: `${id}-${i + 1}`, prompt, target, hint }))

const L = (
  id: string, level: Level, title: string, description: string, instructions: string,
  requiredAccuracy: number, rows: [string, string, string?][],
): Lesson => ({ id, method: 'pinyin', level, title, description, instructions, requiredAccuracy, exercises: E(id, rows) })

export const PINYIN_LESSONS: Lesson[] = [
  L('py-b1', 'beginner', 'Initials', 'b p m f d t n l g k h', 'Type the initial shown. Pinyin uses the same letters as the English keyboard.', 85,
    [['b', 'b'], ['p', 'p'], ['m', 'm'], ['f', 'f'], ['d', 'd'], ['t', 't'], ['zh', 'zh'], ['ch', 'ch'], ['sh', 'sh']]),
  L('py-b2', 'beginner', 'Simple Finals', 'a o e i u ü', 'Type the ü final with the letter v on a standard keyboard.', 85,
    [['a', 'a'], ['o', 'o'], ['e', 'e'], ['i', 'i'], ['u', 'u'], ['ü (type v)', 'v']]),
  L('py-b3', 'beginner', 'Four Tones & Neutral', 'mā má mǎ mà ma', 'After the syllable, type the tone number 1–4 (5 for neutral).', 85,
    [['mā', 'ma1'], ['má', 'ma2'], ['mǎ', 'ma3'], ['mà', 'ma4'], ['ma (neutral)', 'ma5']]),
  L('py-i1', 'intermediate', 'Compound Finals', 'ia ie iao uo uai ui', 'Compound finals combine two or three vowels. Tone marks go on a, e, or the last vowel.', 88,
    [['jiā', 'jia1'], ['xiè', 'xie4'], ['xiǎo', 'xiao3'], ['guó', 'guo2'], ['huài', 'huai4'], ['guì', 'gui4']]),
  L('py-i2', 'intermediate', 'Syllable Practice', 'Two-syllable words', 'Type each syllable with its tone number; spaces are optional.', 88,
    [['nǐ hǎo', 'ni3hao3'], ['xièxie', 'xie4xie5'], ['péngyou', 'peng2you5'], ['xuéxí', 'xue2xi2'], ['Zhōngguó', 'zhong1guo2']]),
  L('py-i3', 'intermediate', 'Vocabulary', 'Everyday Simplified Chinese vocabulary', 'Type the pinyin for each word.', 88,
    [['键盘 keyboard', 'jian4pan2'], ['电脑 computer', 'dian4nao3'], ['学校 school', 'xue2xiao4'], ['老师 teacher', 'lao3shi1'], ['女 woman', 'nv3']]),
  L('py-a1', 'advanced', 'Short Phrases', 'Three- and four-syllable phrases', 'Stay accurate on tones.', 90,
    [['谢谢你', 'xie4xie5ni3'], ['我爱中国', 'wo3ai4zhong1guo2'], ['早上好', 'zao3shang5hao3'], ['打字练习', 'da3zi4lian4xi2']]),
  L('py-a2', 'advanced', 'Sentence Practice', 'Full sentences in pinyin', 'Type the whole sentence without spaces.', 92,
    [['我喜欢学中文', 'wo3xi3huan5xue2zhong1wen2'], ['今天天气很好', 'jin1tian1tian1qi4hen3hao3'], ['请问洗手间在哪里', 'qing3wen4xi3shou3jian1zai4na3li3']]),
]

export const PINYIN_IME_LESSONS: Lesson[] = [
  {
    id: 'py-ime-1', method: 'pinyin', level: 'beginner', title: 'IME: Single Characters',
    description: 'Use your OS Simplified Chinese (Pinyin) IME', instructions: 'Type the pinyin, choose the character with your IME (usually a number key or Space), and commit.',
    requiredAccuracy: 90,
    exercises: ['你', '好', '我', '爱', '中', '国'].map((c, i) => ({ id: `py-ime-1-${i}`, prompt: c, target: c })),
  },
  {
    id: 'py-ime-2', method: 'pinyin', level: 'intermediate', title: 'IME: Words & Sentences',
    description: 'Commit whole words and sentences', instructions: 'Candidate selection differs between IMEs; only the committed text is compared.',
    requiredAccuracy: 90,
    exercises: ['你好', '谢谢', '学习中文', '今天天气很好', '我喜欢打字'].map((c, i) => ({ id: `py-ime-2-${i}`, prompt: c, target: c })),
  },
]
