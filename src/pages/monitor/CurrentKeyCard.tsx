import { Card, Descriptions, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import { MODIFIER_CODES, type MonitorState } from '../../engine/keyboard'

export function CurrentKeyCard({ state }: { state: MonitorState }) {
  const { t } = useTranslation()
  const mods = Object.entries(state.modifiers).filter(([, v]) => v).map(([k]) => k)
  const held = [...state.active]
  const heldMods = held.filter((c) => MODIFIER_CODES.has(c))
  return (
    <Card title={t('keyboard:current.title')} size="small">
      <Descriptions column={1} size="small" data-testid="monitor-current">
        <Descriptions.Item label={t('keyboard:current.physical')}><code data-testid="cur-code">{state.lastKey?.code ?? '—'}</code></Descriptions.Item>
        <Descriptions.Item label={t('keyboard:current.logical')}><code data-testid="cur-key">{state.lastKey ? (state.lastKey.key === ' ' ? '␣' : state.lastKey.key) : '—'}</code></Descriptions.Item>
        <Descriptions.Item label={t('keyboard:current.modifiers')}>{mods.length ? mods.map((m) => <Tag key={m}>{m}</Tag>) : '—'}</Descriptions.Item>
        <Descriptions.Item label={t('keyboard:current.modifierDown')}>{heldMods.length ? heldMods.join(', ') : '—'}</Descriptions.Item>
        <Descriptions.Item label={t('keyboard:current.held')}>{held.join(', ') || '—'}</Descriptions.Item>
      </Descriptions>
    </Card>
  )
}
