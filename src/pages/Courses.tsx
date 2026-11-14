import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button, Card, Descriptions, Drawer, Empty, List, Progress, Space, Tabs, Tag } from 'antd'
import { CheckCircleFilled, LockOutlined } from '@ant-design/icons'
import { IME_LESSONS, LEVELS, METHODS, PATH_LESSONS, isUnlocked, lessonsByLevel } from '../data'
import { useFormat } from '../i18n/format'
import { useLessonText } from '../i18n/useLesson'
import type { Lesson, Method } from '../engine/types'
import { completedSet, useApp } from '../store/app'

export function Courses() {
  const { t } = useTranslation()
  const f = useFormat()
  const lt = useLessonText()
  const navigate = useNavigate()
  const progress = useApp((s) => s.progress)
  const sessions = useApp((s) => s.sessions)
  const done = completedSet(progress)
  const [detail, setDetail] = useState<Lesson | null>(null)
  const byId = new Map(progress.map((p) => [p.lessonId, p]))

  const start = (l: Lesson, ime = false) => {
    navigate(`/${l.method}?lesson=${l.id}&start=1${ime ? '&mode=ime' : ''}`)
  }

  const history = sessions.filter((s) => s.passed).slice().reverse()

  return (
    <div>
      <h2 className="kf-page-title">{t('courses:title')}</h2>
      <div className="kf-sub-title">{t('courses:subtitle')}</div>

      <Tabs
        items={[
          ...METHODS.map((m: Method) => {
            const total = PATH_LESSONS[m].length
            const completed = PATH_LESSONS[m].filter((l) => done.has(l.id)).length
            return {
              key: m,
              label: t(`common:method.${m}`),
              children: (
                <Space direction="vertical" style={{ width: '100%' }} size={16}>
                  <Progress percent={Math.round((completed / total) * 100)} format={() => t('courses:progress', { completed, total })} />
                  {LEVELS.map((lv) => (
                    <Card key={lv} title={t(`common:level.${lv}`)} size="small" data-testid={`course-${m}-${lv}`}>
                      <List
                        dataSource={lessonsByLevel(m, lv)}
                        renderItem={(l) => {
                          const unlocked = isUnlocked(l, done)
                          const p = byId.get(l.id)
                          return (
                            <List.Item
                              actions={[
                                <Button key="d" onClick={() => setDetail(l)} data-testid={`details-${l.id}`}>{t('courses:details')}</Button>,
                                <Button key="s" type="primary" disabled={!unlocked} onClick={() => start(l)} data-testid={`start-${l.id}`}>
                                  {unlocked ? (done.has(l.id) ? t('courses:practiceAgain') : t('courses:start')) : t('courses:locked')}
                                </Button>,
                              ]}
                            >
                              <List.Item.Meta
                                title={<>{lt.title(l)} {done.has(l.id) && <CheckCircleFilled style={{ color: 'var(--kf-ok)' }} />}{!unlocked && <LockOutlined />}</>}
                                description={`${lt.description(l)} · ${t('courses:need', { accuracy: l.requiredAccuracy })}${p ? ` · ${t('courses:best', { accuracy: f.number(p.bestAccuracy), wpm: f.number(p.bestWpm) })}` : ''}${unlocked ? '' : ` · ${t('courses:unlockHint')}`}`}
                              />
                            </List.Item>
                          )
                        }}
                      />
                    </Card>
                  ))}
                  {m !== 'english' && (
                    <Card title={t('courses:systemIme')} size="small">
                      <List
                        dataSource={IME_LESSONS[m as 'zhuyin' | 'pinyin']}
                        renderItem={(l) => (
                          <List.Item actions={[<Button key="s" onClick={() => start(l, true)}>{t('courses:start')}</Button>]}>
                            <List.Item.Meta title={lt.title(l)} description={lt.description(l)} />
                          </List.Item>
                        )}
                      />
                    </Card>
                  )}
                </Space>
              ),
            }
          }),
          {
            key: 'history',
            label: t('courses:history'),
            children:
              history.length === 0 ? (
                <Empty description={t('courses:historyEmpty')} />
              ) : (
                <List
                  data-testid="completed-history"
                  dataSource={history}
                  renderItem={(s) => (
                    <List.Item>
                      <List.Item.Meta
                        title={(() => { const l = [...PATH_LESSONS.english, ...PATH_LESSONS.zhuyin, ...PATH_LESSONS.pinyin, ...IME_LESSONS.zhuyin, ...IME_LESSONS.pinyin].find((x) => x.id === s.lessonId); return l ? lt.title(l) : s.lessonId })()}
                        description={`${f.dateTime(s.startedAt)} · ${t(`common:method.${s.method}`)}`}
                      />
                      <Tag>{f.number(s.wpm)} {t('common:wpm')}</Tag><Tag color="success">{f.number(s.accuracy)}%</Tag>
                    </List.Item>
                  )}
                />
              ),
          },
        ]}
      />

      <Drawer open={!!detail} onClose={() => setDetail(null)} title={detail ? lt.title(detail) : undefined} width={420}>
        {detail && (
          <>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label={t('courses:drawer.method')}>{t(`common:method.${detail.method}`)}</Descriptions.Item>
              <Descriptions.Item label={t('courses:drawer.level')}>{t(`common:level.${detail.level}`)}</Descriptions.Item>
              <Descriptions.Item label={t('courses:drawer.requiredAccuracy')}>{detail.requiredAccuracy}%</Descriptions.Item>
              <Descriptions.Item label={t('courses:drawer.exercises')}>{detail.exercises.length}</Descriptions.Item>
              {detail.timeLimitSec && <Descriptions.Item label={t('courses:drawer.timeLimit')}>{t('common:units.seconds', { value: detail.timeLimitSec })}</Descriptions.Item>}
            </Descriptions>
            <p style={{ marginTop: 16 }}>{lt.description(detail)}</p>
            <p><b>{t('courses:drawer.instructions')}</b> {lt.instructions(detail)}</p>
            <Button type="primary" disabled={!isUnlocked(detail, done)} onClick={() => start(detail)}>{t('courses:drawer.startLesson')}</Button>
          </>
        )}
      </Drawer>
    </div>
  )
}
