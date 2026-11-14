import { Alert, Segmented, Space } from 'antd'
import { useTranslation } from 'react-i18next'
import type { Method, PracticeMode } from '../../engine/types'

interface Props {
  method: Exclude<Method, 'english'>
  mode: PracticeMode
  onChange: (mode: PracticeMode) => void
}

/** Simulated / System IME switch plus the explanation that goes with the active mode. */
export function ModeBanner({ method, mode, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <Space direction="vertical" style={{ width: '100%', marginBottom: 16 }}>
      <Segmented
        value={mode}
        onChange={(v) => onChange(v as PracticeMode)}
        options={[
          { label: t('common:practice.simulatedMode'), value: 'simulated' },
          { label: t('common:practice.imeMode'), value: 'ime' },
        ]}
        data-testid="mode-switch"
      />
      {mode === 'ime' ? (
        <Alert type="warning" showIcon message={t(`${method}:ime.title`)} description={t(`${method}:ime.description`)} />
      ) : (
        <Alert type="info" showIcon message={t(`${method}:sim.title`)} description={t(`${method}:sim.description`)} />
      )}
    </Space>
  )
}
