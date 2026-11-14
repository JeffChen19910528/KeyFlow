import type { HTMLAttributes, Ref } from 'react'
import { Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import type { CharState } from '../../engine/validation'
import { FINGER_BY_CODE } from '../../data/fingers'

interface Props {
  areaRef: Ref<HTMLDivElement>
  handlers: Pick<HTMLAttributes<HTMLDivElement>, 'onKeyDown' | 'onKeyUp' | 'onBlur'>
  prompt?: string // shown big when it differs from the target (e.g. the Chinese word for a Zhuyin sequence)
  hint?: string
  targetChars: string[]
  states: CharState[]
  cursor: number
  started: boolean
  next?: { char: string; code: string; showKeyName: boolean } // omitted when finger guidance is off
}

const codeLabel = (c: string) => c.replace(/^Key|^Digit/, '')

/** Focusable typing surface: target text with live per-character feedback and the next-key hint. */
export function SimulatedArea({ areaRef, handlers, prompt, hint, targetChars, states, cursor, started, next }: Props) {
  const { t } = useTranslation()
  return (
    <div ref={areaRef} tabIndex={0} className="kf-typing-area" data-testid="typing-area" {...handlers}>
      {prompt && <div className="kf-big" data-testid="exercise-prompt">{prompt}</div>}
      <div className="kf-target-text" data-testid="target-text" aria-label={t('common:practice.targetText')}>
        {targetChars.map((c, i) => (
          <span key={i} className={`kf-c-${states[i]} ${i === cursor ? 'kf-c-current' : ''}`} data-state={states[i]}>
            {c}
          </span>
        ))}
      </div>
      {hint && <Typography.Text type="secondary">{hint}</Typography.Text>}
      <div style={{ marginTop: 8, color: 'var(--kf-muted)' }}>
        {started ? t('common:practice.correctHint') : t('common:practice.startHint')}
      </div>
      {next && (
        <div style={{ marginTop: 8 }} data-testid="finger-hint">
          {t('common:practice.next')} <span className="kf-key-chip">{next.char === ' ' ? t('common:practice.space') : next.char}</span>
          {next.showKeyName && <>{t('common:practice.keyLabel')} <span className="kf-key-chip">{codeLabel(next.code)}</span></>}
          {FINGER_BY_CODE[next.code] && (
            <Tag color="blue">{t(`english:fingerGuide.fingers.${FINGER_BY_CODE[next.code]}`, { defaultValue: FINGER_BY_CODE[next.code] })}</Tag>
          )}
        </div>
      )}
    </div>
  )
}
