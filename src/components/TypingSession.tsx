import { useCallback, useEffect, useMemo } from 'react'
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
import { usePracticeSession } from './session/usePracticeSession'
import { useApp } from '../store/app'
import { useLessonText } from '../i18n/useLesson'
import type { Lesson, PracticeMode, SessionResult } from '../engine/types'
import { charsOf, cpLength } from '../engine/session'
import { compareText } from '../engine/validation'
import { calcAccuracy, calcWpm } from '../engine/scoring'
import { INPUT_METHODS, nextKeyCodes } from '../engine/inputMethod'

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

  const keys = usePressedKeys()
  const { method, exercises } = lesson
  const practice = usePracticeSession(exercises)
  const { session, exercise, actions } = practice

  const now = useSessionClock(session.startedAt, session.finished, lesson.timeLimitSec, actions.finish)
  const saveResult = useCallback((r: SessionResult) => void recordSession(r), [recordSession])
  const result = useSessionResult(session, lesson, mode, saveResult)
  const simulated = useSimulatedInput(method, practice, keys)
  const ime = useImeInput(practice, keys)

  useEffect(() => {
    ;(mode === 'ime' ? ime.inputRef.current : simulated.areaRef.current)?.focus()
  }, [mode, ime.inputRef, simulated.areaRef])

  const targetChars = charsOf(exercise.target)
  const cursor = cpLength(session.typed)
  const states = useMemo(() => compareText(exercise.target, mode === 'ime' ? '' : session.typed), [exercise.target, mode, session.typed])
  const nextChar = targetChars[cursor]
  // Stable array identity between clock ticks, so the memoized keyboard does not re-render for them.
  const nextCodes = useMemo(
    () => (mode === 'simulated' && !session.finished ? nextKeyCodes(method, nextChar) : []),
    [mode, session.finished, method, nextChar],
  )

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
          next={nextCodes.length && prefs.showFingerGuide ? { char: nextChar, code: nextCodes[0], showKeyName: INPUT_METHODS[method].showKeyName } : undefined}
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
          overlay={INPUT_METHODS[method].overlay}
          fingerGuide={prefs.showFingerGuide}
        />
      )}
    </Space>
  )
}
