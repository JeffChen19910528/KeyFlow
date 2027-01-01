import { Card, Table, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import type { KeyEventRecord } from '../../engine/keyboard'
import type { TextEvent } from './useTextEvents'

const PAGINATION = { pageSize: 8, hideOnSinglePage: true }

export function KeyHistoryCard({ history }: { history: KeyEventRecord[] }) {
  const { t } = useTranslation()
  return (
    <Card title={t('keyboard:history.title', { count: history.length })} size="small">
      <Table
        size="small"
        rowKey="id"
        pagination={PAGINATION}
        dataSource={history}
        data-testid="monitor-history"
        locale={{ emptyText: t('keyboard:history.empty') }}
        columns={[
          { title: t('keyboard:history.type'), dataIndex: 'type', render: (type: string) => <Tag color={type === 'keydown' ? 'blue' : 'default'}>{type}</Tag> },
          { title: 'code', dataIndex: 'code' },
          { title: 'key', dataIndex: 'key', render: (k: string) => (k === ' ' ? '␣' : k) },
          { title: t('keyboard:history.mods'), dataIndex: 'modifiers', render: (m: string[]) => m.join('+') || '—' },
        ]}
      />
    </Card>
  )
}

export function TextEventsCard({ events }: { events: TextEvent[] }) {
  const { t } = useTranslation()
  return (
    <Card title={t('keyboard:textEvents.title', { count: events.length })} size="small">
      <Table
        size="small"
        rowKey="id"
        pagination={PAGINATION}
        dataSource={events}
        locale={{ emptyText: t('keyboard:textEvents.empty') }}
        columns={[
          { title: t('keyboard:textEvents.event'), dataIndex: 'type' },
          { title: t('keyboard:textEvents.data'), dataIndex: 'data' },
        ]}
      />
    </Card>
  )
}
