import { useState } from 'react'
import { Alert, Button, Space, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { Keyboard } from '../components/Keyboard'
import { PrivacyNotice } from '../components/PrivacyNotice'
import { useKeyboardMonitor } from './monitor/useKeyboardMonitor'
import { useTextEvents } from './monitor/useTextEvents'
import { CurrentKeyCard } from './monitor/CurrentKeyCard'
import { TextInputCard } from './monitor/TextInputCard'
import { KeyHistoryCard, TextEventsCard } from './monitor/EventTables'

export function Monitor() {
  const { t } = useTranslation()
  const [active, setActive] = useState(false)
  const keyboard = useKeyboardMonitor(active)
  const textLog = useTextEvents(active)
  const { state, panelRef } = keyboard
  const { events: text, ime, handlers: textHandlers } = textLog

  const clear = () => {
    keyboard.reset()
    textLog.reset()
  }

  return (
    <div>
      <h2 className="kf-page-title">{t('keyboard:title')}</h2>
      <div className="kf-sub-title">{t('keyboard:subtitle')}</div>

      <Space style={{ marginBottom: 12 }}>
        {!active ? (
          <Button type="primary" onClick={() => { setActive(true); setTimeout(keyboard.focusPanel, 0) }} data-testid="monitor-start">
            {t('keyboard:start')}
          </Button>
        ) : (
          <Button danger onClick={() => setActive(false)} data-testid="monitor-stop">{t('keyboard:stop')}</Button>
        )}
        <Button onClick={clear} data-testid="monitor-clear">{t('keyboard:clear')}</Button>
        <Tag color={active ? 'green' : 'default'} data-testid="monitor-status">{active ? t('keyboard:status.monitoring') : t('keyboard:status.stopped')}</Tag>
      </Space>

      <div
        ref={panelRef}
        tabIndex={0}
        className="kf-typing-area"
        data-testid="monitor-panel"
        style={{ marginBottom: 16 }}
      >
        <Typography.Text type="secondary">
          {active ? t('keyboard:panel.activeHint') : t('keyboard:panel.idleHint')}
        </Typography.Text>
        <div style={{ marginTop: 12 }}>
          <Keyboard pressed={state.active} />
        </div>
      </div>

      <div className="kf-grid kf-grid-2">
        <CurrentKeyCard state={state} />
        <TextInputCard active={active} ime={ime} handlers={textHandlers} />
      </div>

      <div className="kf-grid kf-grid-2" style={{ marginTop: 16 }}>
        <KeyHistoryCard history={state.history} />
        <TextEventsCard events={text} />
      </div>

      <div style={{ marginTop: 16 }}>
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message={t('keyboard:limitations.title')}
          description={t('keyboard:limitations.description')}
        />
        <PrivacyNotice />
      </div>
    </div>
  )
}
