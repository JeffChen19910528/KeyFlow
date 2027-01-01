import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Tabs } from 'antd'
import { METHODS } from '../data'
import { MethodCourses } from './courses/MethodCourses'
import { CompletedHistory } from './courses/CompletedHistory'
import { LessonDrawer } from './courses/LessonDrawer'
import { lessonPath } from './lessonRoute'
import type { Lesson, PracticeMode } from '../engine/types'
import { useApp } from '../store/app'
import { useCompletedLessons } from '../store/useCompletedLessons'

export function Courses() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const progress = useApp((s) => s.progress)
  const completed = useCompletedLessons()
  const progressById = useMemo(() => new Map(progress.map((p) => [p.lessonId, p])), [progress])
  const [detail, setDetail] = useState<Lesson | null>(null)

  const start = (lesson: Lesson, mode?: PracticeMode) => navigate(lessonPath(lesson, mode))

  return (
    <div>
      <h2 className="kf-page-title">{t('courses:title')}</h2>
      <div className="kf-sub-title">{t('courses:subtitle')}</div>

      <Tabs
        items={[
          ...METHODS.map((m) => ({
            key: m,
            label: t(`common:method.${m}`),
            children: <MethodCourses method={m} completed={completed} progressById={progressById} onDetails={setDetail} onStart={start} />,
          })),
          { key: 'history', label: t('courses:history'), children: <CompletedHistory /> },
        ]}
      />

      <LessonDrawer lesson={detail} completed={completed} onClose={() => setDetail(null)} onStart={start} />
    </div>
  )
}
