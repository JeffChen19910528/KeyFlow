import { Button, Card, Result, Space, Statistic } from 'antd'
import { useTranslation } from 'react-i18next'
import type { Lesson, SessionResult } from '../engine/types'

interface Props {
  lesson: Lesson
  result: SessionResult
  onRetry: () => void
  onNext?: () => void
  onExit: () => void
}

export function ResultPanel({ lesson, result, onRetry, onNext, onExit }: Props) {
  const { t } = useTranslation()
  const topErrors = Object.entries(result.errors).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const accuracy = lesson.requiredAccuracy
  return (
    <Card data-testid="result-panel">
      <Result
        status={result.passed ? 'success' : 'warning'}
        title={result.passed ? t('common:practice.result.passTitle') : t('common:practice.result.failTitle')}
        subTitle={
          result.passed
            ? t('common:practice.result.passSubtitle', { accuracy })
            : t('common:practice.result.failSubtitle', { accuracy })
        }
        extra={
          <Space wrap>
            <Button onClick={onRetry} data-testid="retry-btn">{t('common:practice.result.retry')}</Button>
            {result.passed && onNext && (
              <Button type="primary" onClick={onNext} data-testid="next-btn">{t('common:practice.result.nextLesson')}</Button>
            )}
            <Button onClick={onExit}>{t('common:practice.result.back')}</Button>
          </Space>
        }
      />
      <Space size={48} wrap style={{ display: 'flex', justifyContent: 'center' }}>
        <Statistic title={t('common:accuracy')} value={result.accuracy} suffix="%" data-testid="res-accuracy" />
        <Statistic title={t('common:wpm')} value={result.wpm} data-testid="res-wpm" />
        <Statistic title={t('common:practice.result.time')} value={Math.round(result.durationMs / 1000)} suffix={t('common:units.secShort')} />
        <Statistic title={t('common:practice.result.keystrokes')} value={result.totalTyped} />
      </Space>
      {topErrors.length > 0 && (
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <div style={{ color: 'var(--kf-muted)' }}>{t('common:practice.result.keysToPractice')}</div>
          {topErrors.map(([k, c]) => (
            <span key={k} className="kf-key-chip">{k === ' ' ? '␣' : k} ×{c}</span>
          ))}
        </div>
      )}
    </Card>
  )
}
