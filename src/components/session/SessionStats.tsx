import { Card, Progress, Space, Statistic, Typography } from 'antd'
import { useTranslation } from 'react-i18next'

interface Props {
  title: string
  current: number
  total: number
  progressPct: number
  wpm: number
  accuracy: number
  remainingSec?: number // present only for timed tests
}

export function SessionStats({ title, current, total, progressPct, wpm, accuracy, remainingSec }: Props) {
  const { t } = useTranslation()
  return (
    <Card size="small">
      <Space size={32} wrap style={{ width: '100%', justifyContent: 'space-between' }}>
        <div style={{ minWidth: 200, flex: 1 }}>
          <Typography.Text type="secondary">{t('common:practice.exerciseProgress', { title, current, total })}</Typography.Text>
          <Progress percent={progressPct} size="small" showInfo={false} />
        </div>
        <Statistic title={t('common:wpm')} value={wpm} valueStyle={{ fontSize: 20 }} data-testid="live-wpm" />
        <Statistic title={t('common:accuracy')} value={accuracy} suffix="%" valueStyle={{ fontSize: 20 }} data-testid="live-accuracy" />
        {remainingSec !== undefined && (
          <Statistic title={t('common:practice.timeLeft')} value={remainingSec} suffix={t('common:units.secShort')} valueStyle={{ fontSize: 20 }} />
        )}
      </Space>
    </Card>
  )
}
