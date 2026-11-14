import { Card, Tabs, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { Keyboard } from './Keyboard'
import type { Method } from '../engine/types'
import { ZHUYIN_GROUPS, ZHUYIN_MAP, symbolToCode } from '../engine/zhuyin'
import { PINYIN_COMPOUND_FINALS, PINYIN_FINALS, PINYIN_INITIALS, PINYIN_TONES } from '../engine/pinyin'

const TONE_KEY: Record<string, string> = { 'ˉ': 'first', 'ˊ': 'second', 'ˇ': 'third', 'ˋ': 'fourth', '˙': 'neutral' }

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

export function Reference({ method }: { method: Method }) {
  const { t } = useTranslation()
  if (method === 'english') {
    return (
      <Card title={t('english:fingerGuide.title')} size="small">
        <p>{t('english:fingerGuide.description')}</p>
        <Keyboard fingerGuide />
      </Card>
    )
  }
  if (method === 'zhuyin') {
    return (
      <Card title={t('zhuyin:ref.title')} size="small" data-testid="zhuyin-reference">
        <Tabs
          items={[
            {
              key: 'map', label: t('zhuyin:ref.tabMap'),
              children: <Keyboard overlay={ZHUYIN_MAP} />,
            },
            {
              key: 'symbols', label: t('zhuyin:ref.tabSymbols'),
              children: (
                <>
                  <ZhuyinGroup title={t('zhuyin:ref.initials')} symbols={ZHUYIN_GROUPS.initials} />
                  <ZhuyinGroup title={t('zhuyin:ref.medials')} symbols={ZHUYIN_GROUPS.medials} />
                  <ZhuyinGroup title={t('zhuyin:ref.finals')} symbols={ZHUYIN_GROUPS.finals} />
                  <ZhuyinGroup title={t('zhuyin:ref.tones')} symbols={ZHUYIN_GROUPS.tones} />
                  <Typography.Text type="secondary">{t('zhuyin:ref.firstToneNote')}</Typography.Text>
                </>
              ),
            },
          ]}
        />
      </Card>
    )
  }
  return (
    <Card title={t('pinyin:ref.title')} size="small" data-testid="pinyin-reference">
      <Tabs
        items={[
          {
            key: 'init', label: t('pinyin:ref.tabInitials'),
            children: (
              <>
                <Typography.Text strong>{t('pinyin:ref.initials')}</Typography.Text>
                <div>{PINYIN_INITIALS.map((s) => <span key={s} className="kf-key-chip">{s}</span>)}</div>
                <Typography.Text strong>{t('pinyin:ref.finals')}</Typography.Text>
                <div>{PINYIN_FINALS.map((s) => <span key={s} className="kf-key-chip">{s}</span>)}</div>
                <Typography.Text strong>{t('pinyin:ref.compound')}</Typography.Text>
                <div>{PINYIN_COMPOUND_FINALS.map((s) => <span key={s} className="kf-key-chip">{s}</span>)}</div>
              </>
            ),
          },
          {
            key: 'tones', label: t('pinyin:ref.tabTones'),
            children: (
              <ul>
                {PINYIN_TONES.map((tone) => (
                  <li key={tone.n}><b>{tone.n === 5 ? '5 / 0' : tone.n}</b> — {t(`pinyin:ref.toneNames.${tone.n}`)}: <span className="kf-key-chip">{tone.example}</span></li>
                ))}
              </ul>
            ),
          },
          {
            key: 'kb', label: t('pinyin:ref.tabKeyboard'),
            children: (
              <>
                <Keyboard fingerGuide />
                <ul style={{ marginTop: 12 }}>
                  <li>{t('pinyin:ref.guide.qwerty')}</li>
                  <li>{t('pinyin:ref.guide.umlaut')}</li>
                  <li>{t('pinyin:ref.guide.toneNumbers')}</li>
                  <li>{t('pinyin:ref.guide.realIme')}</li>
                </ul>
              </>
            ),
          },
        ]}
      />
    </Card>
  )
}
