import { Card, Tabs, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { Keyboard } from '../Keyboard'
import { PINYIN_COMPOUND_FINALS, PINYIN_FINALS, PINYIN_INITIALS, PINYIN_TONES } from '../../engine/pinyin'

const SOUND_GROUPS = [
  ['initials', PINYIN_INITIALS],
  ['finals', PINYIN_FINALS],
  ['compound', PINYIN_COMPOUND_FINALS],
] as const

export function PinyinReference() {
  const { t } = useTranslation()
  return (
    <Card title={t('pinyin:ref.title')} size="small" data-testid="pinyin-reference">
      <Tabs
        items={[
          {
            key: 'init', label: t('pinyin:ref.tabInitials'),
            children: SOUND_GROUPS.map(([group, sounds]) => (
              <div key={group}>
                <Typography.Text strong>{t(`pinyin:ref.${group}`)}</Typography.Text>
                <div>{sounds.map((s) => <span key={s} className="kf-key-chip">{s}</span>)}</div>
              </div>
            )),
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
