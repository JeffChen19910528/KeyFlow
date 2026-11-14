import { App as AntApp, Button, Card, InputNumber, Popconfirm, Radio, Space, Switch, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { PrivacyNotice } from '../components/PrivacyNotice'
import { LanguageSelect } from '../components/LanguageSelect'
import { useApp } from '../store/app'

export function Settings() {
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const reset = useApp((s) => s.reset)
  const sessionCount = useApp((s) => s.sessions.length)
  const { t } = useTranslation()
  const { message } = AntApp.useApp()

  return (
    <div>
      <h2 className="kf-page-title">{t('settings:title')}</h2>
      <div className="kf-sub-title">{t('settings:subtitle')}</div>

      <Card title={t('settings:preferences.title')} style={{ marginBottom: 16 }}>
        <Space direction="vertical" size={16}>
          <div>
            <Typography.Text strong>{t('settings:preferences.theme')}</Typography.Text><br />
            <Radio.Group
              value={prefs.theme}
              onChange={(e) => void setPref('theme', e.target.value)}
              options={[
                { label: t('settings:preferences.light'), value: 'light' },
                { label: t('settings:preferences.dark'), value: 'dark' },
              ]}
              optionType="button"
              data-testid="theme-radio"
            />
          </div>
          <div>
            <Switch checked={prefs.showKeyboard} onChange={(v) => void setPref('showKeyboard', v)} data-testid="pref-keyboard" /> {t('settings:preferences.showKeyboard')}
          </div>
          <div>
            <Switch checked={prefs.showFingerGuide} onChange={(v) => void setPref('showFingerGuide', v)} data-testid="pref-finger" /> {t('settings:preferences.fingerGuide')}
          </div>
          <div>
            {t('settings:preferences.dailyGoal')}{' '}
            <InputNumber min={1} max={240} value={prefs.dailyGoalMin} onChange={(v) => v && void setPref('dailyGoalMin', v)} data-testid="pref-goal" /> {t('settings:preferences.minutes')}
          </div>
        </Space>
      </Card>

      <Card title={t('settings:language.title')} style={{ marginBottom: 16 }}>
        <p>{t('settings:language.description')}</p>
        <LanguageSelect testId="lang-select-settings" width={180} />
      </Card>

      <Card title={t('settings:data.title')} style={{ marginBottom: 16 }}>
        <p>{t('settings:data.description', { count: sessionCount })}</p>
        <Popconfirm
          title={t('settings:data.confirmTitle')}
          description={t('settings:data.confirmDescription')}
          okText={t('settings:data.confirmOk')}
          cancelText={t('settings:data.cancel')}
          okButtonProps={{ danger: true, ...({ 'data-testid': 'reset-confirm' } as Record<string, string>) }}
          onConfirm={async () => {
            await reset()
            message.success(t('settings:data.success'))
          }}
        >
          <Button danger data-testid="reset-btn">{t('settings:data.reset')}</Button>
        </Popconfirm>
      </Card>

      <PrivacyNotice />
    </div>
  )
}
