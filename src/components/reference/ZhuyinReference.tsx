import { Card, Tabs, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { Keyboard } from '../Keyboard'
import { ZHUYIN_GROUPS, ZHUYIN_MAP, symbolToCode } from '../../engine/zhuyin'

const TONE_KEY: Record<string, string> = { 'ˉ': 'first', 'ˊ': 'second', 'ˇ': 'third', 'ˋ': 'fourth', '˙': 'neutral' }
const GROUPS = ['initials', 'medials', 'finals', 'tones'] as const

const keyName = (code?: string) => (code === 'Space' ? 'Space' : code?.replace(/^Key|^Digit/, '').replace('Semicolon', ';').replace('Comma', ',').replace('Period', '.').replace('Slash', '/').replace('Minus', '-'))

function ZhuyinGroup({ title, symbols }: { title: string; symbols: readonly string[] }) {
  const { t } = useTranslation()
  return (
    <div style={{ marginBottom: 12 }}>
      <Typography.Text strong>{title}</Typography.Text>
      <div>
        {symbols.map((s) => (
          <span key={s} className="kf-key-chip" title={TONE_KEY[s] ? t(`zhuyin:ref.toneNames.${TONE_KEY[s]}`) : undefined}>
            {s} <small style={{ color: 'var(--kf-muted)' }}>{keyName(symbolToCode(s))}</small>
          </span>
        ))}
      </div>
    </div>
  )
}

export function ZhuyinReference() {
  const { t } = useTranslation()
  return (
    <Card title={t('zhuyin:ref.title')} size="small" data-testid="zhuyin-reference">
      <Tabs
        items={[
          { key: 'map', label: t('zhuyin:ref.tabMap'), children: <Keyboard overlay={ZHUYIN_MAP} /> },
          {
            key: 'symbols', label: t('zhuyin:ref.tabSymbols'),
            children: (
              <>
                {GROUPS.map((g) => <ZhuyinGroup key={g} title={t(`zhuyin:ref.${g}`)} symbols={ZHUYIN_GROUPS[g]} />)}
                <Typography.Text type="secondary">{t('zhuyin:ref.firstToneNote')}</Typography.Text>
              </>
            ),
          },
        ]}
      />
    </Card>
  )
}
