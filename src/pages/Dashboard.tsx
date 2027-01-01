import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, Empty, List, Progress, Statistic, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import { PrivacyNotice } from '../components/PrivacyNotice'
import { useFormat } from '../i18n/format'
import { useLessonText } from '../i18n/useLesson'
import { useApp } from '../store/app'
import { useCompletedLessons } from '../store/useCompletedLessons'
import { SessionListItem } from '../components/SessionListItem'
import { lessonPath } from './lessonRoute'
import { computeAnalytics } from '../db/analytics'
import { LESSON_IDS, METHODS, PATH_LESSONS, getLesson, isUnlocked } from '../data'

export function Dashboard() {
  const sessions = useApp((s) => s.sessions)
  const progress = useApp((s) => s.progress)
  const done = useCompletedLessons()
  const prefs = useApp((s) => s.prefs)
  const { t } = useTranslation()
  const f = useFormat()
  const lt = useLessonText()
  const navigate = useNavigate()
  const a = useMemo(() => computeAnalytics(sessions, progress, LESSON_IDS), [sessions, progress])

  // Sessions are sorted by startedAt, so walk back from the newest and stop at the first one before today.
  const todayMin = useMemo(() => {
    const startOfDay = new Date().setHours(0, 0, 0, 0)
    let ms = 0
    for (let i = sessions.length - 1; i >= 0 && sessions[i].startedAt >= startOfDay; i--) ms += sessions[i].durationMs
    return ms / 60000
  }, [sessions])
  const goalPct = Math.min(100, Math.round((todayMin / prefs.dailyGoalMin) * 100))

  // next lesson to continue per method
  const upNext = METHODS.map((m) => ({
    method: m,
    lesson: PATH_LESSONS[m].find((l) => !done.has(l.id) && isUnlocked(l, done)),
  }))

  return (
    <div>
      <h2 className="kf-page-title">{t('dashboard:title')}</h2>
      <div className="kf-sub-title">{t('dashboard:subtitle')}</div>

      <div className="kf-grid kf-grid-4" data-testid="dashboard-stats">
        <Card><Statistic title={t('dashboard:stats.practiceTime')} value={f.number(a.totalMinutes)} suffix={t('common:units.minShort')} /></Card>
        <Card><Statistic title={t('dashboard:stats.lessonsCompleted')} value={f.number(a.completedLessons, 0)} /></Card>
        <Card><Statistic title={t('dashboard:stats.avgWpm')} value={a.empty ? '—' : f.number(a.avgWpm)} /></Card>
        <Card><Statistic title={t('dashboard:stats.avgAccuracy')} value={a.empty ? '—' : f.number(a.avgAccuracy)} suffix={a.empty ? '' : '%'} /></Card>
      </div>

      <div className="kf-grid kf-grid-2" style={{ marginTop: 16 }}>
        <Card title={t('dashboard:continue.title')}>
          <List
            dataSource={upNext}
            renderItem={({ method, lesson }) => (
              <List.Item
                actions={[
                  lesson ? (
                    <Button key="go" type="primary" onClick={() => navigate(lessonPath(lesson))} data-testid={`continue-${method}`}>{t('dashboard:continue.start')}</Button>
                  ) : <Tag key="d" color="success">{t('dashboard:continue.allDone')}</Tag>,
                ]}
              >
                <List.Item.Meta title={t(`common:method.${method}`)} description={lesson ? lt.title(lesson) : t('dashboard:continue.allDoneDesc')} />
              </List.Item>
            )}
          />
        </Card>

        <Card title={t('dashboard:goal.title')}>
          <Progress type="circle" percent={goalPct} format={() => t('dashboard:goal.progress', { done: f.number(todayMin), goal: prefs.dailyGoalMin })} />
          <div style={{ marginTop: 12 }}>
            <Link to="/monitor">{t('dashboard:goal.openMonitor')}</Link>
          </div>
        </Card>
      </div>

      <Card title={t('dashboard:recent.title')} style={{ marginTop: 16 }}>
        {sessions.length === 0 ? (
          <Empty description={t('dashboard:recent.empty')} />
        ) : (
          <List
            dataSource={sessions.slice(-5).reverse()} // only the five newest are copied
            renderItem={(s) => {
              const lesson = getLesson(s.lessonId ?? '')
              return (
                <SessionListItem session={s} title={lesson ? lt.title(lesson) : t('dashboard:recent.practice')} accuracyColor={s.passed ? 'success' : 'warning'} />
              )
            }}
          />
        )}
      </Card>

      <div style={{ marginTop: 16 }}><PrivacyNotice compact /></div>
    </div>
  )
}
