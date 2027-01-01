import { List, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../i18n/format'
import type { SessionResult } from '../engine/types'

/** One stored session as a list row (dashboard "recent" and course history). */
export function SessionListItem({ session, title, accuracyColor }: { session: SessionResult; title: React.ReactNode; accuracyColor: string }) {
  const { t } = useTranslation()
  const f = useFormat()
  return (
    <List.Item>
      <List.Item.Meta title={title} description={`${f.dateTime(session.startedAt)} · ${t(`common:method.${session.method}`)}`} />
      <Tag>{f.number(session.wpm)} {t('common:wpm')}</Tag>
      <Tag color={accuracyColor}>{f.number(session.accuracy)}%</Tag>
    </List.Item>
  )
}
