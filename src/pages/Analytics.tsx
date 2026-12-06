import { useMemo } from 'react'
import { Card, Empty, Progress, Statistic } from 'antd'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../store/app'
import { computeAnalytics } from '../db/analytics'
import { useFormat } from '../i18n/format'
import { LESSON_IDS } from '../data'

const COLOR = '#6366f1'

function ChartCard({ title, empty, children }: { title: string; empty: boolean; children: React.ReactNode }) {
  const { t } = useTranslation()
  return (
    <Card title={title}>
      {empty ? <Empty description={t('analytics:noData')} /> : <div style={{ width: '100%', height: 280 }}>{children}</div>}
    </Card>
  )
}

const margin = { top: 8, right: 12, bottom: 18, left: 0 }

export function Analytics() {
  const sessions = useApp((s) => s.sessions)
  const progress = useApp((s) => s.progress)
  const { t } = useTranslation()
  const f = useFormat()
  const a = useMemo(() => computeAnalytics(sessions, progress, LESSON_IDS), [sessions, progress])
  const xLabel = (value: string) => ({ value, position: 'insideBottom' as const, offset: -10 })

  return (
    <div>
      <h2 className="kf-page-title">{t('analytics:title')}</h2>
      <div className="kf-sub-title">{t('analytics:subtitle')}</div>

      {a.empty && (
        <Card style={{ marginBottom: 16 }} data-testid="analytics-empty">
          <Empty description={t('analytics:empty')} />
        </Card>
      )}

      <div className="kf-grid kf-grid-4" data-testid="analytics-stats">
        <Card><Statistic title={t('analytics:stats.totalTime')} value={f.number(a.totalMinutes)} suffix={t('common:units.minShort')} data-testid="stat-time" /></Card>
        <Card><Statistic title={t('analytics:stats.completed')} value={f.number(a.completedLessons, 0)} data-testid="stat-lessons" /></Card>
        <Card><Statistic title={t('analytics:stats.avgWpm')} value={a.empty ? '—' : f.number(a.avgWpm)} data-testid="stat-wpm" /></Card>
        <Card><Statistic title={t('analytics:stats.avgAccuracy')} value={a.empty ? '—' : f.number(a.avgAccuracy)} suffix={a.empty ? '' : '%'} data-testid="stat-accuracy" /></Card>
      </div>

      <div className="kf-grid kf-grid-2" style={{ marginTop: 16 }}>
        <ChartCard title={t('analytics:charts.daily')} empty={a.daily.length === 0}>
          <ResponsiveContainer>
            <BarChart data={a.daily} margin={margin}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(d: string) => f.shortDate(d)} label={xLabel(t('analytics:axes.date'))} />
              <YAxis />
              <Tooltip labelFormatter={(d) => f.date(String(d))} />
              <Legend verticalAlign="top" />
              <Bar dataKey="minutes" name={t('analytics:series.minutes')} fill={COLOR} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title={t('analytics:charts.speed')} empty={a.speed.length === 0}>
          <ResponsiveContainer>
            <LineChart data={a.speed} margin={margin}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="n" label={xLabel(t('analytics:axes.session'))} />
              <YAxis />
              <Tooltip />
              <Legend verticalAlign="top" />
              <Line dataKey="wpm" name={t('analytics:series.wpm')} stroke={COLOR} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title={t('analytics:charts.accuracy')} empty={a.accuracy.length === 0}>
          <ResponsiveContainer>
            <LineChart data={a.accuracy} margin={margin}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="n" label={xLabel(t('analytics:axes.session'))} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend verticalAlign="top" />
              <Line dataKey="accuracy" name={t('analytics:series.accuracy')} stroke="#16a34a" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title={t('analytics:charts.errors')} empty={a.topErrors.length === 0}>
          <ResponsiveContainer>
            <BarChart data={a.topErrors} margin={margin}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="key" label={xLabel(t('analytics:axes.key'))} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend verticalAlign="top" />
              <Bar dataKey="count" name={t('analytics:series.count')} fill="#dc2626" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Card title={t('analytics:progress.title')} style={{ marginTop: 16 }}>
        {a.progressByMethod.map((p) => (
          <div key={p.method} style={{ marginBottom: 12 }}>
            {t('analytics:progress.lessons', { name: t(`common:method.${p.method}`), completed: p.completed, total: p.total })}
            <Progress percent={p.percent} />
          </div>
        ))}
      </Card>
    </div>
  )
}
