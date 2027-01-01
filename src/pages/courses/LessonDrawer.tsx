import { Button, Descriptions, Drawer } from 'antd'
import { useTranslation } from 'react-i18next'
import { isUnlocked } from '../../data'
import { useLessonText } from '../../i18n/useLesson'
import type { Lesson } from '../../engine/types'

interface Props {
  lesson: Lesson | null // null keeps the drawer closed
  completed: Set<string>
  onClose: () => void
  onStart: (lesson: Lesson) => void
}

export function LessonDrawer({ lesson, completed, onClose, onStart }: Props) {
  const { t } = useTranslation()
  const lt = useLessonText()
  return (
    <Drawer open={!!lesson} onClose={onClose} title={lesson ? lt.title(lesson) : undefined} width={420}>
      {lesson && (
        <>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label={t('courses:drawer.method')}>{t(`common:method.${lesson.method}`)}</Descriptions.Item>
            <Descriptions.Item label={t('courses:drawer.level')}>{t(`common:level.${lesson.level}`)}</Descriptions.Item>
            <Descriptions.Item label={t('courses:drawer.requiredAccuracy')}>{lesson.requiredAccuracy}%</Descriptions.Item>
            <Descriptions.Item label={t('courses:drawer.exercises')}>{lesson.exercises.length}</Descriptions.Item>
            {lesson.timeLimitSec && <Descriptions.Item label={t('courses:drawer.timeLimit')}>{t('common:units.seconds', { value: lesson.timeLimitSec })}</Descriptions.Item>}
          </Descriptions>
          <p style={{ marginTop: 16 }}>{lt.description(lesson)}</p>
          <p><b>{t('courses:drawer.instructions')}</b> {lt.instructions(lesson)}</p>
          <Button type="primary" disabled={!isUnlocked(lesson, completed)} onClick={() => onStart(lesson)}>{t('courses:drawer.startLesson')}</Button>
        </>
      )}
    </Drawer>
  )
}
