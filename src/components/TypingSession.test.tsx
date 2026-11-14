import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TypingSession } from './TypingSession'
import { useApp } from '../store/app'
import { getProgress, getSessions, resetAll } from '../db/db'
import type { Lesson } from '../engine/types'

const lesson: Lesson = {
  id: 'en-test', method: 'english', level: 'beginner', title: 'Test lesson', description: '', instructions: '',
  requiredAccuracy: 80, exercises: [{ id: '1', prompt: 'ab', target: 'ab' }],
}
const imeLesson: Lesson = {
  id: 'zy-ime-test', method: 'zhuyin', level: 'beginner', title: 'IME test', description: '', instructions: '',
  requiredAccuracy: 80, exercises: [{ id: '1', prompt: '你好', target: '你好' }],
}

beforeEach(async () => {
  await resetAll(true)
  await useApp.getState().init()
  vi.useRealTimers()
})

const press = (el: HTMLElement, key: string, code: string, extra: object = {}) => {
  fireEvent.keyDown(el, { key, code, ...extra })
  fireEvent.keyUp(el, { key, code })
}

describe('TypingSession (simulated)', () => {
  it('completes an exercise, shows results and persists the session', async () => {
    render(<TypingSession lesson={lesson} mode="simulated" onExit={() => {}} onRetry={() => {}} />)
    const area = screen.getByTestId('typing-area')
    press(area, 'a', 'KeyA')
    press(area, 'b', 'KeyB')
    expect(await screen.findByTestId('result-panel')).toBeInTheDocument()
    await waitFor(async () => expect(await getSessions()).toHaveLength(1))
    const [p] = await getProgress()
    expect(p).toMatchObject({ lessonId: 'en-test', completed: true })
  })

  it('highlights incorrect characters and fails below the accuracy requirement', async () => {
    render(<TypingSession lesson={lesson} mode="simulated" onExit={() => {}} onRetry={() => {}} />)
    const area = screen.getByTestId('typing-area')
    press(area, 'a', 'KeyA')
    const chars = screen.getByTestId('target-text').querySelectorAll('span')
    expect(chars[0].dataset.state).toBe('correct')
    press(area, 'x', 'KeyX')
    expect(await screen.findByText('Not quite there yet')).toBeInTheDocument()
    const [s] = await vi.waitFor(async () => {
      const r = await getSessions()
      expect(r).toHaveLength(1)
      return r
    })
    expect(s.passed).toBe(false)
    expect(s.errors).toEqual({ b: 1 })
  })

  it('ignores auto-repeat keydowns (no duplicate input)', async () => {
    render(<TypingSession lesson={lesson} mode="simulated" onExit={() => {}} onRetry={() => {}} />)
    const area = screen.getByTestId('typing-area')
    fireEvent.keyDown(area, { key: 'a', code: 'KeyA' })
    fireEvent.keyDown(area, { key: 'a', code: 'KeyA', repeat: true })
    fireEvent.keyDown(area, { key: 'a', code: 'KeyA', repeat: true })
    expect(screen.queryByTestId('result-panel')).toBeNull()
    expect(screen.getByTestId('target-text').querySelectorAll('[data-state="correct"]')).toHaveLength(1)
  })
})

describe('TypingSession (system IME)', () => {
  it('only compares committed text, not the composition string', async () => {
    render(<TypingSession lesson={imeLesson} mode="ime" onExit={() => {}} onRetry={() => {}} />)
    const input = screen.getByTestId('ime-input') as HTMLInputElement
    fireEvent.compositionStart(input)
    input.value = 'ㄋㄧˇㄏㄠˇ'
    fireEvent.compositionUpdate(input, { data: 'ㄋㄧˇㄏㄠˇ' })
    fireEvent.input(input)
    expect(screen.queryByTestId('result-panel')).toBeNull()
    expect(screen.getByTestId('ime-status')).toHaveTextContent('Composing')

    input.value = '妳好'
    fireEvent.compositionEnd(input, { data: '妳好' })
    expect(await screen.findByTestId('ime-mismatch')).toBeInTheDocument()
    await act(async () => { await new Promise((r) => setTimeout(r, 10)) })

    input.value = '你好'
    fireEvent.compositionEnd(input, { data: '你好' })
    fireEvent.input(input) // duplicate notification for the same commit
    expect(await screen.findByTestId('result-panel')).toBeInTheDocument()
    await waitFor(async () => expect(await getSessions()).toHaveLength(1))
  })
})
