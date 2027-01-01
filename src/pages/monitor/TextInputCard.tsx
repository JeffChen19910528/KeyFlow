import { Card, Input, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import type { ImeState } from '../../engine/ime'
import type { useTextEvents } from './useTextEvents'

interface Props {
  active: boolean
  ime: ImeState
  handlers: ReturnType<typeof useTextEvents>['handlers']
}

export function TextInputCard({ active, ime, handlers }: Props) {
  const { t } = useTranslation()
  return (
    <Card title={t('keyboard:text.title')} size="small">
      <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
        {t('keyboard:text.description')}
      </Typography.Paragraph>
      <Input.TextArea
        rows={2}
        placeholder={active ? t('keyboard:text.placeholderActive') : t('keyboard:text.placeholderIdle')}
        data-testid="monitor-textarea"
        {...handlers}
      />
      <div style={{ marginTop: 8 }} data-testid="monitor-ime">
        {ime.composing ? <Tag color="processing">{t('keyboard:text.composing', { text: ime.preedit || '…' })}</Tag> : <Tag>{t('keyboard:text.notComposing')}</Tag>}
        <span>{t('keyboard:text.committed')} <b data-testid="monitor-committed">{ime.committed || '—'}</b></span>
      </div>
      <div style={{ marginTop: 8 }}>
        <Typography.Text type="secondary">{t('keyboard:text.passwordNote')}</Typography.Text>
        <Input.Password placeholder={t('keyboard:text.passwordPlaceholder')} data-keyflow-ignore="true" autoComplete="new-password" data-testid="monitor-password" style={{ marginTop: 4 }} />
      </div>
    </Card>
  )
}
