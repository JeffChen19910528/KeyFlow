import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card, Collapse, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { TypingSession } from '../components/TypingSession'
import { Reference } from '../components/Reference'
import { LessonList } from './method/LessonList'
import { LessonDetail } from './method/LessonDetail'
import { ModeBanner } from './method/ModeBanner'
import { IME_LESSONS, PATH_LESSONS, isUnlocked } from '../data'
import type { Lesson, Method, PracticeMode } from '../engine/types'
import { completedSet, useApp } from '../store/app'

/** Practice page for one input method; owns only navigation state (which lesson / mode / running). */
export function MethodPage({ method }: { method: Method }) {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const progress = useApp((s) => s.progress)
  const completed = completedSet(progress)
  const hasIme = method !== 'english'

  const [mode, setMode] = useState<PracticeMode>(params.get('mode') === 'ime' && hasIme ? 'ime' : 'simulated')
  const [started, setStarted] = useState(params.get('start') === '1')
  const [runKey, setRunKey] = useState(0)

  const lessons: Lesson[] = mode === 'ime' && hasIme ? IME_LESSONS[method as 'zhuyin' | 'pinyin'] : PATH_LESSONS[method]
  const lesson = lessons.find((l) => l.id === params.get('lesson')) ?? null
  const next = lesson ? lessons.slice(lessons.indexOf(lesson) + 1).find((l) => isUnlocked(l, completed)) : undefined

  // Switching method via the sidebar keeps the component mounted: reset local state.
  useEffect(() => {
    setStarted(params.get('start') === '1')
    setMode(params.get('mode') === 'ime' && hasIme ? 'ime' : 'simulated')
    setRunKey(0)
  }, [method]) // eslint-disable-line react-hooks/exhaustive-deps

  const select = (l: Lesson) => {
    setStarted(false)
    setParams({ lesson: l.id, ...(mode === 'ime' ? { mode: 'ime' } : {}) }, { replace: true })
  }
  const changeMode = (m: PracticeMode) => {
    setMode(m)
    setStarted(false)
    setParams({}, { replace: true })
  }
  const exit = () => {
    setStarted(false)
    setRunKey((k) => k + 1)
  }

  return (
    <div>
      <h2 className="kf-page-title">{t(`common:method.${method}`)}</h2>
      <div className="kf-sub-title">{t(`${method}:intro`)}</div>

      {method !== 'english' && <ModeBanner method={method} mode={mode} onChange={changeMode} />}

      <div className="kf-grid kf-split">
        <LessonList lessons={lessons} selectedId={lesson?.id} completed={completed} onSelect={select} />

        <div>
          {!lesson && <Card><Typography.Text type="secondary">{t('common:practice.selectPrompt')}</Typography.Text></Card>}
          {lesson && !started && <LessonDetail lesson={lesson} onStart={() => setStarted(true)} />}
          {lesson && started && (
            <TypingSession
              key={`${lesson.id}-${mode}-${runKey}`}
              lesson={lesson}
              mode={mode}
              onExit={exit}
              onRetry={() => setRunKey((k) => k + 1)}
              onNext={next ? () => { select(next); setStarted(true) } : undefined}
            />
          )}
          <Collapse
            style={{ marginTop: 16 }}
            items={[{ key: 'ref', label: t('common:practice.reference'), children: <Reference method={method} /> }]}
          />
        </div>
      </div>
    </div>
  )
}
