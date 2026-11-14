import { Card, List, Tag } from 'antd'
import { CheckCircleFilled, LockOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { Lesson } from '../../engine/types'
import { isUnlocked } from '../../data'
import { useLessonText } from '../../i18n/useLesson'

interface Props {
  lessons: Lesson[]
  selectedId?: string
  completed: Set<string>
  onSelect: (lesson: Lesson) => void
}

export function LessonList({ lessons, selectedId, completed, onSelect }: Props) {
  const { t } = useTranslation()
  const lt = useLessonText()
  return (
    <Card title={t('common:practice.lessons')} size="small" data-testid="lesson-list" bodyStyle={{ padding: 0 }}>
      <List
        dataSource={lessons}
        renderItem={(l) => {
          const unlocked = isUnlocked(l, completed)
          return (
            <List.Item
              key={l.id}
              className={unlocked ? '' : 'kf-lesson-locked'}
              style={{ cursor: unlocked ? 'pointer' : 'not-allowed', paddingInline: 16, background: selectedId === l.id ? 'var(--kf-accent-soft)' : undefined }}
              onClick={() => unlocked && onSelect(l)}
              title={unlocked ? undefined : t('courses:unlockHint')}
              data-testid={`lesson-${l.id}`}
            >
              <List.Item.Meta
                title={<>{lt.title(l)} {completed.has(l.id) && <CheckCircleFilled style={{ color: 'var(--kf-ok)' }} />}{!unlocked && <LockOutlined />}</>}
                description={<Tag>{t(`common:level.${l.level}`)}</Tag>}
              />
            </List.Item>
          )
        }}
      />
    </Card>
  )
}
