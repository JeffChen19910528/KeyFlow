import { Button, Card, List, Progress, Space } from 'antd'
import { CheckCircleFilled, LockOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { IME_LESSONS, LEVELS, PATH_LESSONS, hasSystemIme, isUnlocked, lessonsByLevel } from '../../data'
import { useFormat } from '../../i18n/format'
import { useLessonText } from '../../i18n/useLesson'
import type { Lesson, Method, PracticeMode } from '../../engine/types'
import type { LessonProgress } from '../../domain/models'

interface Props {
  method: Method
  completed: Set<string>
  progressById: Map<string, LessonProgress>
  onDetails: (lesson: Lesson) => void
  onStart: (lesson: Lesson, mode?: PracticeMode) => void
}

/** One method's course tab: overall progress, the leveled learning path and the system IME lessons. */
export function MethodCourses({ method, completed, progressById, onDetails, onStart }: Props) {
  const { t } = useTranslation()
  const f = useFormat()
  const lt = useLessonText()
  const total = PATH_LESSONS[method].length
  const doneCount = PATH_LESSONS[method].filter((l) => completed.has(l.id)).length

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Progress percent={Math.round((doneCount / total) * 100)} format={() => t('courses:progress', { completed: doneCount, total })} />
      {LEVELS.map((lv) => (
        <Card key={lv} title={t(`common:level.${lv}`)} size="small" data-testid={`course-${method}-${lv}`}>
          <List
            dataSource={lessonsByLevel(method, lv)}
            renderItem={(l) => {
              const unlocked = isUnlocked(l, completed)
              const p = progressById.get(l.id)
              return (
                <List.Item
                  actions={[
                    <Button key="d" onClick={() => onDetails(l)} data-testid={`details-${l.id}`}>{t('courses:details')}</Button>,
                    <Button key="s" type="primary" disabled={!unlocked} onClick={() => onStart(l)} data-testid={`start-${l.id}`}>
                      {unlocked ? (completed.has(l.id) ? t('courses:practiceAgain') : t('courses:start')) : t('courses:locked')}
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    title={<>{lt.title(l)} {completed.has(l.id) && <CheckCircleFilled style={{ color: 'var(--kf-ok)' }} />}{!unlocked && <LockOutlined />}</>}
                    description={`${lt.description(l)} · ${t('courses:need', { accuracy: l.requiredAccuracy })}${p ? ` · ${t('courses:best', { accuracy: f.number(p.bestAccuracy), wpm: f.number(p.bestWpm) })}` : ''}${unlocked ? '' : ` · ${t('courses:unlockHint')}`}`}
                  />
                </List.Item>
              )
            }}
          />
        </Card>
      ))}
      {hasSystemIme(method) && (
        <Card title={t('courses:systemIme')} size="small">
          <List
            dataSource={IME_LESSONS[method]}
            renderItem={(l) => (
              <List.Item actions={[<Button key="s" onClick={() => onStart(l, 'ime')}>{t('courses:start')}</Button>]}>
                <List.Item.Meta title={lt.title(l)} description={lt.description(l)} />
              </List.Item>
            )}
          />
        </Card>
      )}
    </Space>
  )
}
