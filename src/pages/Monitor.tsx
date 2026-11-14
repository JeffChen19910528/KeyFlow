import { useState } from 'react'
import { Alert, Button, Card, Descriptions, Input, Space, Table, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { Keyboard } from '../components/Keyboard'
import { PrivacyNotice } from '../components/PrivacyNotice'
import { MODIFIER_CODES } from '../engine/keyboard'
import { useKeyboardMonitor } from './monitor/useKeyboardMonitor'
import { useTextEvents } from './monitor/useTextEvents'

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

  const mods = Object.entries(state.modifiers).filter(([, v]) => v).map(([k]) => k)
  const heldMods = [...state.active].filter((c) => MODIFIER_CODES.has(c))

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
        <Card title={t('keyboard:current.title')} size="small">
          <Descriptions column={1} size="small" data-testid="monitor-current">
            <Descriptions.Item label={t('keyboard:current.physical')}><code data-testid="cur-code">{state.lastKey?.code ?? '—'}</code></Descriptions.Item>
            <Descriptions.Item label={t('keyboard:current.logical')}><code data-testid="cur-key">{state.lastKey ? (state.lastKey.key === ' ' ? '␣' : state.lastKey.key) : '—'}</code></Descriptions.Item>
            <Descriptions.Item label={t('keyboard:current.modifiers')}>{mods.length ? mods.map((m) => <Tag key={m}>{m}</Tag>) : '—'}</Descriptions.Item>
            <Descriptions.Item label={t('keyboard:current.modifierDown')}>{heldMods.length ? heldMods.join(', ') : '—'}</Descriptions.Item>
            <Descriptions.Item label={t('keyboard:current.held')}>{[...state.active].join(', ') || '—'}</Descriptions.Item>
          </Descriptions>
        </Card>

        <Card title={t('keyboard:text.title')} size="small">
          <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
            {t('keyboard:text.description')}
          </Typography.Paragraph>
          <Input.TextArea
            rows={2}
            placeholder={active ? t('keyboard:text.placeholderActive') : t('keyboard:text.placeholderIdle')}
            data-testid="monitor-textarea"
            {...textHandlers}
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
      </div>

      <div className="kf-grid kf-grid-2" style={{ marginTop: 16 }}>
        <Card title={t('keyboard:history.title', { count: state.history.length })} size="small">
          <Table
            size="small"
            rowKey="id"
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            dataSource={state.history}
            data-testid="monitor-history"
            locale={{ emptyText: t('keyboard:history.empty') }}
            columns={[
              { title: t('keyboard:history.type'), dataIndex: 'type', render: (t: string) => <Tag color={t === 'keydown' ? 'blue' : 'default'}>{t}</Tag> },
              { title: 'code', dataIndex: 'code' },
              { title: 'key', dataIndex: 'key', render: (k: string) => (k === ' ' ? '␣' : k) },
              { title: t('keyboard:history.mods'), dataIndex: 'modifiers', render: (m: string[]) => m.join('+') || '—' },
            ]}
          />
        </Card>
        <Card title={t('keyboard:textEvents.title', { count: text.length })} size="small">
          <Table
            size="small"
            rowKey="id"
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            dataSource={text}
            locale={{ emptyText: t('keyboard:textEvents.empty') }}
            columns={[
              { title: t('keyboard:textEvents.event'), dataIndex: 'type' },
              { title: t('keyboard:textEvents.data'), dataIndex: 'data' },
            ]}
          />
        </Card>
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
