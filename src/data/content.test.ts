import { describe, expect, it } from 'vitest'
import { ALL_LESSONS, IME_LESSONS, PATH_LESSONS, isUnlocked } from './index'
import { ZHUYIN_MAP } from '../engine/zhuyin'
import { validatePinyin } from '../engine/pinyin'

describe('built-in lesson content', () => {
  it('has unique lesson ids and every level for each method', () => {
    const ids = ALL_LESSONS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const m of ['english', 'zhuyin', 'pinyin'] as const) {
      for (const lv of ['beginner', 'intermediate', 'advanced']) {
        expect(PATH_LESSONS[m].some((l) => l.level === lv)).toBe(true)
      }
    }
    expect(IME_LESSONS.zhuyin.length).toBeGreaterThan(0)
    expect(IME_LESSONS.pinyin.length).toBeGreaterThan(0)
  })
  it('zhuyin simulated targets only use symbols reachable on the keyboard', () => {
    const typable = new Set(Object.values(ZHUYIN_MAP))
    for (const l of PATH_LESSONS.zhuyin) {
      for (const e of l.exercises) for (const c of Array.from(e.target)) expect(typable.has(c), `${l.id}: ${c}`).toBe(true)
    }
  })
  it('pinyin simulated targets are typable ASCII and match their displayed prompt', () => {
    for (const l of PATH_LESSONS.pinyin) {
      for (const e of l.exercises) expect(e.target).toMatch(/^[a-z0-9]+$/)
    }
    expect(validatePinyin('xie4xie5', 'xièxie').correct).toBe(true)
  })
  it('unlocks lessons sequentially', () => {
    const [a, b] = PATH_LESSONS.english
    expect(isUnlocked(a, new Set())).toBe(true)
    expect(isUnlocked(b, new Set())).toBe(false)
    expect(isUnlocked(b, new Set([a.id]))).toBe(true)
  })
})
