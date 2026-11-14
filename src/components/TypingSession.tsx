import { useCallback, useEffect, useMemo, useState } from 'react'
import { Space } from 'antd'
import { Keyboard } from './Keyboard'
import { ResultPanel } from './ResultPanel'
import { SessionStats } from './session/SessionStats'
import { SimulatedArea } from './session/SimulatedArea'
import { ImePanel } from './session/ImePanel'
import { usePressedKeys } from './session/usePressedKeys'
import { useSessionClock } from './session/useSessionClock'
import { useSessionResult } from './session/useSessionResult'
import { useSimulatedInput } from './session/useSimulatedInput'
import { useImeInput } from './session/useImeInput'
import { useApp } from '../store/app'
import { useLessonText } from '../i18n/useLesson'
import type { Lesson, PracticeMode } from '../engine/types'
import { createSession, finishSession } from '../engine/session'
import { compareText } from '../engine/validation'
import { calcAccuracy, calcWpm } from '../engine/scoring'
import { keyOverlay, nextKeyCodes } from '../engine/inputMethod'

interface Props {
  lesson: Lesson
  mode: PracticeMode
  onExit: () => void
  onRetry: () => void
  onNext?: () => void
}

/**
 * Practice session container. It owns the session state and wires the focused hooks together;
 * input handling, the clock, result creation and rendering each live in ./session/*.
 * The store is touched in exactly one place: persisting the finished result.
 */
export function TypingSession({ lesson, mode, onExit, onRetry, onNext }: Props) {
  const prefs = useApp((s) => s.prefs)
  const recordSession = useApp((s) => s.recordSession)
  const lt = useLessonText()

  const [session, setSession] = useState(createSession)
  const keys = usePressedKeys()
  const { method, exercises } = lesson
  const exercise = exercises[Math.min(session.index, exercises.length - 1)]

  const endSession = useCallback((endAt: number) => setSession((p) => finishSession(p, endAt)), [])
  const now = useSessionClock(session.startedAt, session.finished, lesson.timeLimitSec, endSession)
  const result = useSessionResult(session, lesson, mode, (r) => void recordSession(r))
  const simulated = useSimulatedInput({ method, exercises, session, setSession, keys })
  const ime = useImeInput({ exercises, session, setSession, keys })

  useEffect(() => {
    ;(mode === 'ime' ? ime.inputRef.current : simulated.areaRef.current)?.focus()
  }, [mode, ime.inputRef, simulated.areaRef])

  const targetChars = useMemo(() => Array.from(exercise.target), [exercise.target])
  const cursor = Array.from(session.typed).length
  const states = useMemo(() => compareText(exercise.target, mode === 'ime' ? '' : session.typed), [exercise.target, mode, session.typed])
  const nextChar = targetChars[cursor]
  const nextCodes = mode === 'simulated' && !session.finished ? nextKeyCodes(method, nextChar) : []

  if (result) return <ResultPanel lesson={lesson} result={result} onRetry={onRetry} onNext={onNext} onExit={onExit} />

  const elapsed = session.startedAt ? (session.endedAt ?? now) - session.startedAt : 0
  const isTimed = !!lesson.timeLimitSec
  const remainingSec = !isTimed ? undefined : session.startedAt ? Math.max(0, Math.ceil(lesson.timeLimitSec! - elapsed / 1000)) : lesson.timeLimitSec

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <SessionStats
        title={lt.title(lesson)}
        current={Math.min(session.index + 1, exercises.length)}
        total={exercises.length}
        progressPct={Math.round(((session.finished ? exercises.length : session.index) / exercises.length) * 100)}
        wpm={elapsed < 2000 ? 0 : calcWpm(session.correct, elapsed)} // avoid meaningless spikes in the first seconds
        accuracy={calcAccuracy(session.correct, session.total)}
        remainingSec={remainingSec}
      />

      {mode === 'simulated' ? (
        <SimulatedArea
          areaRef={simulated.areaRef}
          handlers={simulated.handlers}
          prompt={exercise.prompt !== exercise.target ? lt.prompt(exercise) : undefined}
          hint={lt.hint(exercise)}
          targetChars={targetChars}
          states={states}
          cursor={cursor}
          started={session.startedAt !== null}
          next={nextCodes.length && prefs.showFingerGuide ? { char: nextChar, code: nextCodes[0], showKeyName: method === 'zhuyin' } : undefined}
        />
      ) : (
        <ImePanel
          inputRef={ime.inputRef}
          handlers={ime.handlers}
          prompt={lt.prompt(exercise)}
          target={exercise.target}
          ime={ime.ime}
          mismatch={session.lastMismatch}
        />
      )}

      {prefs.showKeyboard && (
        <Keyboard
          pressed={keys.pressed}
          target={nextCodes}
          wrong={simulated.wrong}
          overlay={keyOverlay(method)}
          fingerGuide={prefs.showFingerGuide}
        />
      )}
    </Space>
  )
}
