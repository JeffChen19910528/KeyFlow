import { useMemo } from 'react'
import { Empty, List } from 'antd'
import { useTranslation } from 'react-i18next'
import { SessionListItem } from '../../components/SessionListItem'
import { getLesson } from '../../data'
import { useLessonText } from '../../i18n/useLesson'
import { useApp } from '../../store/app'

export function CompletedHistory() {
  const { t } = useTranslation()
  const lt = useLessonText()
  const sessions = useApp((s) => s.sessions)
  // newest first
  const history = useMemo(() => sessions.filter((s) => s.passed).reverse(), [sessions])

  if (history.length === 0) return <Empty description={t('courses:historyEmpty')} />
  return (
    <List
      data-testid="completed-history"
      dataSource={history}
      renderItem={(s) => {
        const lesson = getLesson(s.lessonId ?? '') // O(1) per row
        return <SessionListItem session={s} title={lesson ? lt.title(lesson) : s.lessonId} accuracyColor="success" />
      }}
    />
  )
}
