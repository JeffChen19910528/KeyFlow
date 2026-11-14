import type { Exercise, Lesson, Level } from '../engine/types'

const ex = (id: string, lines: string[]): Exercise[] =>
  lines.map((target, i) => ({ id: `${id}-${i + 1}`, prompt: target, target }))

const L = (
  id: string, level: Level, title: string, description: string, instructions: string,
  requiredAccuracy: number, lines: string[], timeLimitSec?: number,
): Lesson => ({
  id, method: 'english', level, title, description, instructions, requiredAccuracy,
  timeLimitSec, exercises: ex(id, lines),
})

export const ENGLISH_LESSONS: Lesson[] = [
  L('en-b1', 'beginner', 'Home Row: Left & Right', 'Rest your fingers on A S D F and J K L ;', 'Keep index fingers on the F and J bumps. Type each line without looking at the keyboard.', 85,
    ['asdf jkl;', 'fjfj dkdk slsl a;a;', 'fdsa jkl; fdsa jkl;', 'ask a sad lad; fall flask']),
  L('en-b2', 'beginner', 'Home Row Words', 'Real words from the home row keys', 'Use the finger shown on the keyboard guide for each key.', 85,
    ['dad sad fad lad', 'ask all fall hall', 'a lad had a flask', 'salad flasks glass']),
  L('en-b3', 'beginner', 'Top Row: Q to P', 'Reach up from the home row', 'Return fingers to the home row after each reach.', 85,
    ['qwer uiop', 'tyty ryry wiwi', 'quiet power write', 'type your poetry']),
  L('en-b4', 'beginner', 'Bottom Row: Z to M', 'Reach down from the home row', 'Keep wrists level and relaxed.', 85,
    ['zxcv nm,.', 'bvbv nmnm cxcx', 'next zoo comb vim', 'zebras climb nimbly']),
  L('en-i1', 'intermediate', 'Common Words', 'High-frequency English words', 'Aim for a steady rhythm rather than raw speed.', 90,
    ['the and for are but not you all', 'with have this that from they', 'would there their what about which', 'people because through between']),
  L('en-i2', 'intermediate', 'Short Sentences', 'Capitals and punctuation', 'Use the opposite-hand Shift key for capital letters.', 90,
    ['The quick brown fox jumps over the lazy dog.', 'Practice makes progress, not perfection.', 'Can you type this sentence without errors?', 'Typing well is a skill anyone can learn.']),
  L('en-i3', 'intermediate', 'Numbers & Symbols', 'The number row and common punctuation', 'Keep your hands anchored and stretch only the finger you need.', 88,
    ['1234 5678 90', 'Call 555-0199 at 9:30 today.', 'Total: $42.50 (tax included).', 'Items #7, #8, and #9 are ready!']),
  L('en-a1', 'advanced', 'Paragraph Practice', 'Sustained typing across a full paragraph', 'Keep going through small mistakes; accuracy matters more than speed.', 92,
    ['Good typing is built on habit. Place your fingers on the home row, keep your eyes on the text, and let your hands find the keys. Over time the movements become automatic.',
     'Speed will arrive as a side effect of accuracy. Slow, clean practice beats fast, sloppy practice every single time.']),
  L('en-a2', 'advanced', 'Tricky Combinations', 'Difficult letter pairs and long words', 'Slow down on awkward pairs, then build speed.', 92,
    ['Unfortunately, the committee acknowledged several miscellaneous discrepancies.', 'Rhythm, sphinx, and strengths contain very few vowels.', 'Accommodating the exceptional circumstances required considerable perseverance.']),
  L('en-a3', 'advanced', '60-Second Timed Test', 'Type as much as you can in one minute', 'The test ends when time is up or the text is finished.', 90,
    ['The art of typing is simple to describe and slow to master. Every keystroke is a small decision made by your fingers, guided by memory instead of sight. As the weeks pass the decisions become faster and the errors become rarer.',
     'A steady pace is the secret to a high score. Rushing leads to mistakes, and mistakes cost more time than they save. Breathe, relax your shoulders, and let the words flow across the screen one after another.',
     'When you reach the end of a long passage you will notice something surprising: you were not thinking about the keys at all. You were thinking about the meaning of the words, which is exactly how skilled typists work.'],
    60),
]
