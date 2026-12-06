import { describe, expect, it } from 'vitest'
import { calcAccuracy, calcWpm } from './scoring'
import { compareText, matchesTarget, tally } from './validation'
import { attachKeyboard, createState, isSensitiveTarget, reduceKeyEvent, type KeyEventLike } from './keyboard'
import { createImeState, reduceIme } from './ime'
import { ZHUYIN_MAP, keysToZhuyin, validateZhuyin } from './zhuyin'
import { applyTone, numberedToMarked, validatePinyin } from './pinyin'
import { backspace, buildResult, createSession, submitCommitted, typeChar } from './session'
import type { Exercise } from './types'

const ev = (type: 'keydown' | 'keyup', code: string, key: string, extra: Partial<KeyEventLike> = {}): KeyEventLike => ({
  type, code, key, repeat: false, isComposing: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...extra,
})

describe('scoring', () => {
  it('calculates WPM with 5 chars per word', () => {
    expect(calcWpm(50, 60000)).toBe(10)
    expect(calcWpm(0, 60000)).toBe(0)
    expect(calcWpm(10, 0)).toBe(0)
  })
  it('calculates accuracy', () => {
    expect(calcAccuracy(9, 10)).toBe(90)
    expect(calcAccuracy(1, 3)).toBe(33.3)
    expect(calcAccuracy(0, 0)).toBe(100)
  })
})

describe('english validation', () => {
  it('marks correct/incorrect/pending', () => {
    expect(compareText('cat', 'cx')).toEqual(['correct', 'incorrect', 'pending'])
  })
  it('tallies errors per expected char', () => {
    const t = tally('cat', 'cxt')
    expect(t).toMatchObject({ correct: 2, incorrect: 1, complete: true })
    expect(t.errors).toEqual({ a: 1 })
  })
})

describe('keyboard engine', () => {
  it('tracks keydown and keyup with code and key', () => {
    let s = createState()
    s = reduceKeyEvent(s, ev('keydown', 'KeyA', 'a'))
    expect(s.active.has('KeyA')).toBe(true)
    expect(s.lastKey).toEqual({ code: 'KeyA', key: 'a' })
    s = reduceKeyEvent(s, ev('keyup', 'KeyA', 'a'))
    expect(s.active.has('KeyA')).toBe(false)
    expect(s.history.map((h) => h.type)).toEqual(['keyup', 'keydown'])
  })
  it('separates physical code from logical key (shift)', () => {
    const s = reduceKeyEvent(createState(), ev('keydown', 'KeyA', 'A', { shiftKey: true }))
    expect(s.lastKey).toEqual({ code: 'KeyA', key: 'A' })
    expect(s.history[0].modifiers).toEqual(['Shift'])
  })
  it('handles modifier keys', () => {
    let s = reduceKeyEvent(createState(), ev('keydown', 'ShiftLeft', 'Shift', { shiftKey: true }))
    expect(s.modifiers.shift).toBe(true)
    s = reduceKeyEvent(s, ev('keydown', 'ControlLeft', 'Control', { shiftKey: true, ctrlKey: true }))
    expect(s.modifiers).toMatchObject({ shift: true, ctrl: true })
    s = reduceKeyEvent(s, ev('keyup', 'ShiftLeft', 'Shift', { ctrlKey: true }))
    expect(s.modifiers).toMatchObject({ shift: false, ctrl: true })
  })
  it('does not duplicate history for auto-repeat', () => {
    let s = reduceKeyEvent(createState(), ev('keydown', 'KeyA', 'a'))
    s = reduceKeyEvent(s, ev('keydown', 'KeyA', 'a', { repeat: true }))
    s = reduceKeyEvent(s, ev('keydown', 'KeyA', 'a', { repeat: true }))
    expect(s.history).toHaveLength(1)
    expect(s.active.has('KeyA')).toBe(true)
  })
  it('flags password and opted-out fields as sensitive', () => {
    const pw = document.createElement('input')
    pw.type = 'password'
    const ignored = document.createElement('div')
    ignored.setAttribute('data-keyflow-ignore', '')
    const child = document.createElement('input')
    ignored.appendChild(child)
    expect(isSensitiveTarget(pw)).toBe(true)
    expect(isSensitiveTarget(child)).toBe(true)
    expect(isSensitiveTarget(document.createElement('input'))).toBe(false)
  })
  it('excludes sensitive fields and detaches cleanly', () => {
    const root = document.createElement('div')
    const pw = document.createElement('input')
    pw.type = 'password'
    const txt = document.createElement('input')
    root.append(pw, txt)
    document.body.appendChild(root)
    const seen: string[] = []
    const { detach } = attachKeyboard(root, (e) => seen.push(e.code))
    pw.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', bubbles: true }))
    txt.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', bubbles: true }))
    expect(seen).toEqual(['KeyT'])
    detach()
    txt.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyU', bubbles: true }))
    expect(seen).toEqual(['KeyT'])
    root.remove()
  })
})

describe('IME composition', () => {
  it('keeps composition separate from committed text', () => {
    let s = createImeState()
    s = reduceIme(s, { type: 'compositionstart' })
    s = reduceIme(s, { type: 'compositionupdate', data: 'ㄋㄧˇ' })
    s = reduceIme(s, { type: 'input', isComposing: true, value: 'ㄋㄧˇ' })
    expect(s).toMatchObject({ composing: true, preedit: 'ㄋㄧˇ', committed: '' })
    s = reduceIme(s, { type: 'compositionend', data: '你' })
    s = reduceIme(s, { type: 'input', isComposing: false, value: '你' })
    expect(s).toMatchObject({ composing: false, preedit: '', committed: '你' })
  })
  it('ignores duplicate input for the same commit', () => {
    let s = reduceIme(createImeState(), { type: 'input', isComposing: false, value: '你' })
    const again = reduceIme(s, { type: 'input', isComposing: false, value: '你' })
    expect(again).toBe(s)
    s = reduceIme(s, { type: 'input', isComposing: false, value: '你好' })
    expect(s.committed).toBe('你好')
  })
  it('compares committed text with target', () => {
    expect(matchesTarget('你好', ' 你好 ')).toBe(true)
    expect(matchesTarget('你好', '妳好')).toBe(false)
  })
})

describe('zhuyin', () => {
  it('maps the Taiwan layout', () => {
    expect(ZHUYIN_MAP.Digit1).toBe('ㄅ')
    expect(ZHUYIN_MAP.KeyU).toBe('ㄧ')
    expect(ZHUYIN_MAP.Space).toBe('ˉ')
    expect(keysToZhuyin(['KeyS', 'KeyU', 'Digit3', 'KeyC', 'KeyL', 'Digit3'])).toBe('ㄋㄧˇㄏㄠˇ')
  })
  it('validates sequences and reports mistakes', () => {
    expect(validateZhuyin('ㄋㄧˇ', 'ㄋㄧˇ').correct).toBe(true)
    const r = validateZhuyin('ㄋㄧˇ', 'ㄋㄨˇ')
    expect(r.correct).toBe(false)
    expect(r.mistakes).toEqual([{ index: 1, expected: 'ㄧ', got: 'ㄨ' }])
  })
})

describe('pinyin', () => {
  it('places tone marks by the standard rules', () => {
    expect(applyTone('hao', 3)).toBe('hǎo')
    expect(applyTone('gou', 3)).toBe('gǒu')
    expect(applyTone('liu', 2)).toBe('liú')
    expect(applyTone('nv', 3)).toBe('nǚ')
    expect(applyTone('ma', 5)).toBe('ma')
  })
  it('converts numbered pinyin and validates entries', () => {
    expect(numberedToMarked('ni3hao3')).toBe('nǐhǎo')
    expect(validatePinyin('ni3hao3', 'Ni3 Hao3').correct).toBe(true)
    expect(validatePinyin('ni3hao3', 'nǐhǎo').correct).toBe(true)
    expect(validatePinyin('ni3hao3', 'ni2hao3').correct).toBe(false)
  })
})

describe('practice session', () => {
  const exs: Exercise[] = [
    { id: 'a', prompt: 'ab', target: 'ab' },
    { id: 'b', prompt: 'c', target: 'c' },
  ]
  it('completes, scores and flags mistakes', () => {
    let s = createSession()
    s = typeChar(s, exs, 'a', 1000)
    s = typeChar(s, exs, 'x', 2000)
    expect(s.index).toBe(1)
    s = typeChar(s, exs, 'c', 3000)
    expect(s.finished).toBe(true)
    expect(s.errors).toEqual({ b: 1 })
    const r = buildResult(s, { lessonId: 'l', method: 'english', mode: 'simulated', requiredAccuracy: 60 })
    expect(r.accuracy).toBe(66.7)
    expect(r.passed).toBe(true)
    expect(r.durationMs).toBe(2000)
    expect(buildResult(s, { lessonId: 'l', method: 'english', mode: 'simulated', requiredAccuracy: 90 }).passed).toBe(false)
  })
  it('supports backspace', () => {
    let s = typeChar(createSession(), exs, 'a')
    s = backspace(s)
    expect(s.typed).toBe('')
  })
  it('IME mode only advances on an exact committed match', () => {
    const ime: Exercise[] = [{ id: 'z', prompt: '你好', target: '你好' }]
    let s = submitCommitted(createSession(), ime, '妳好')
    expect(s.finished).toBe(false)
    expect(s.lastMismatch).toBe('妳好')
    s = submitCommitted(s, ime, '你好')
    expect(s.finished).toBe(true)
    expect(s.correct).toBe(3)
  })
})

describe('session engine scale', () => {
  it('handles a long exercise in linear time and keeps results identical', () => {
    const text = 'ab'.repeat(5000)
    const ex = [{ id: 'long', target: text }] as Exercise[]
    let s = createSession()
    const t = performance.now()
    for (const ch of text) s = typeChar(s, ex, ch, 1)
    expect(performance.now() - t).toBeLessThan(2000)
    expect(s.finished).toBe(true)
    expect(s.correct).toBe(text.length)
  })
})
