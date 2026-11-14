import { memo } from 'react'
import { ARROW_KEYS, KEYBOARD_ROWS, type KeyDef } from '../data/layout'
import { useTranslation } from 'react-i18next'
import { MODIFIER_CODES } from '../engine/keyboard'
import { FINGER_CLASS_BY_CODE } from '../data/fingers'

interface Props {
  pressed?: Set<string> // physical codes currently held
  target?: string[] // codes the learner should press next
  wrong?: string | null // code flagged as a mistake
  overlay?: Record<string, string> // code -> alternate label (e.g. Zhuyin symbol)
  fingerGuide?: boolean
}

function Key({ def, pressed, target, wrong, overlay, fingerGuide }: { def: KeyDef } & Props) {
  if (def.spacer) return <div className="kf-gap" style={{ width: `calc(var(--u) * ${def.w ?? 1})` }} />
  const isPressed = pressed?.has(def.code)
  const cls = [
    'kf-key',
    MODIFIER_CODES.has(def.code) ? 'kf-mod' : '',
    isPressed ? 'kf-pressed' : '',
    target?.includes(def.code) ? 'kf-target' : '',
    wrong === def.code ? 'kf-wrong' : '',
    fingerGuide ? FINGER_CLASS_BY_CODE[def.code] ?? '' : '',
  ].join(' ')
  const alt = overlay?.[def.code]
  return (
    <div
      className={cls}
      data-code={def.code}
      data-pressed={isPressed ? 'true' : 'false'}
      style={{ width: `calc(var(--u) * ${def.w ?? 1})` }}
    >
      {alt ? (
        <>
          <span className="kf-alt">{alt}</span>
          <span className="kf-sub">{def.label}</span>
        </>
      ) : (
        <span>{def.label}</span>
      )}
    </div>
  )
}

function Row({ keys, ...rest }: { keys: KeyDef[] } & Props) {
  return (
    <div className="kf-row">
      {keys.map((d, i) => (
        <Key key={d.spacer ? `s${i}` : d.code} def={d} {...rest} />
      ))}
    </div>
  )
}

function KeyboardImpl(props: Props) {
  const { t } = useTranslation()
  return (
    <div className="kf-keyboard" role="img" aria-label={t('common:aria.keyboard')} data-testid="keyboard">
      <div className="kf-main">
        {KEYBOARD_ROWS.map((r, i) => (
          <Row key={i} keys={r} {...props} />
        ))}
      </div>
      <div className="kf-arrows">
        {ARROW_KEYS.map((r, i) => (
          <Row key={i} keys={r} {...props} />
        ))}
      </div>
    </div>
  )
}

export const Keyboard = memo(KeyboardImpl)
