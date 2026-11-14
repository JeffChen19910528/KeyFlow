import { Button, Card } from 'antd'
import { useTranslation } from 'react-i18next'
import type { Lesson } from '../../engine/types'
import { useLessonText } from '../../i18n/useLesson'

export function LessonDetail({ lesson, onStart }: { lesson: Lesson; onStart: () => void }) {
  const { t } = useTranslation()
  const lt = useLessonText()
  return (
    <Card title={lt.title(lesson)} data-testid="lesson-detail">
      <p>{lt.description(lesson)}</p>
      <p><b>{t('common:practice.instructionsLabel')}</b> {lt.instructions(lesson)}</p>
      <p>
        <b>{t('common:practice.requiredAccuracy')}</b> {lesson.requiredAccuracy}% · {t('common:practice.exerciseCount', { count: lesson.exercises.length })}
        {lesson.timeLimitSec ? ` · ${t('common:practice.timeLimit', { seconds: lesson.timeLimitSec })}` : ''}
      </p>
      <Button type="primary" size="large" onClick={onStart} data-testid="start-btn">{t('common:practice.startLesson')}</Button>
    </Card>
  )
}
