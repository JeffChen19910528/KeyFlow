import type { InputHTMLAttributes, Ref } from 'react'
import { Alert, Card, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import type { ImeState } from '../../engine/ime'

interface Props {
  inputRef: Ref<HTMLInputElement>
  handlers: InputHTMLAttributes<HTMLInputElement>
  prompt: string
  target: string
  ime: ImeState
  mismatch: string | null // last committed text that did not match the target
}

/** System IME practice surface. Shows composition state; only committed text is ever compared. */
export function ImePanel({ inputRef, handlers, prompt, target, ime, mismatch }: Props) {
  const { t } = useTranslation()
  return (
    <Card data-testid="ime-card">
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message={t('common:practice.imeTitle')}
        description={t('common:practice.imeDescription')}
      />
      <div className="kf-big" data-testid="exercise-prompt">{prompt}</div>
      <input
        ref={inputRef}
        className="ant-input ant-input-lg"
        style={{ marginTop: 12 }}
        placeholder={t('common:practice.imePlaceholder')}
        data-testid="ime-input"
        aria-label={t('common:practice.imeAria')}
        autoComplete="off"
        {...handlers}
      />
      <div style={{ marginTop: 8, minHeight: 24 }} data-testid="ime-status">
        {ime.composing ? (
          <Tag color="processing">{t('common:practice.composing', { text: ime.preedit || '…' })}</Tag>
        ) : (
          <Tag>{t('common:practice.idle')}</Tag>
        )}
        {mismatch && <Tag color="error" data-testid="ime-mismatch">{t('common:practice.mismatch', { got: mismatch, target })}</Tag>}
      </div>
    </Card>
  )
}
