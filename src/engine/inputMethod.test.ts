import { describe, expect, it } from 'vitest'
import { charFromKey, charToCode, keyOverlay, nextKeyCodes } from './inputMethod'
import { ZHUYIN_MAP } from './zhuyin'

describe('inputMethod', () => {
  it('maps keystrokes to exercise characters per method', () => {
    expect(charFromKey('english', { code: 'KeyA', key: 'A' })).toBe('A')
    expect(charFromKey('english', { code: 'Space', key: ' ' })).toBe(' ')
    expect(charFromKey('english', { code: 'ShiftLeft', key: 'Shift' })).toBeUndefined()
    // zhuyin uses the physical key, whatever the logical key is
    expect(charFromKey('zhuyin', { code: 'Digit1', key: '!' })).toBe('ㄅ')
    expect(charFromKey('zhuyin', { code: 'Space', key: ' ' })).toBe('ˉ')
    expect(charFromKey('zhuyin', { code: 'KeyZ', key: 'Process' })).toBe('ㄈ')
    expect(charFromKey('zhuyin', { code: 'F5', key: 'F5' })).toBeUndefined()
    // pinyin: lowercase letters/digits, no spaces
    expect(charFromKey('pinyin', { code: 'KeyN', key: 'N' })).toBe('n')
    expect(charFromKey('pinyin', { code: 'Space', key: ' ' })).toBeUndefined()
    expect(charFromKey('pinyin', { code: 'Digit3', key: '3' })).toBe('3')
  })

  it('finds the physical keys to highlight, adding Shift where needed', () => {
    expect(nextKeyCodes('english', 'a')).toEqual(['KeyA'])
    expect(nextKeyCodes('english', 'T')).toEqual(['KeyT', 'ShiftLeft'])
    expect(nextKeyCodes('english', '!')).toEqual(['Digit1', 'ShiftLeft'])
    expect(nextKeyCodes('english', ' ')).toEqual(['Space'])
    expect(nextKeyCodes('zhuyin', 'ㄅ')).toEqual(['Digit1'])
    expect(nextKeyCodes('zhuyin', 'ˇ')).toEqual(['Digit3'])
    expect(nextKeyCodes('pinyin', 'v')).toEqual(['KeyV'])
    expect(nextKeyCodes('english', undefined)).toEqual([])
    expect(nextKeyCodes('english', '€')).toEqual([])
  })

  it('converts characters to key codes and exposes the Zhuyin overlay only for Zhuyin', () => {
    expect(charToCode(';')).toBe('Semicolon')
    expect(charToCode('7')).toBe('Digit7')
    expect(keyOverlay('zhuyin')).toBe(ZHUYIN_MAP)
    expect(keyOverlay('english')).toBeUndefined()
    expect(keyOverlay('pinyin')).toBeUndefined()
  })
})
