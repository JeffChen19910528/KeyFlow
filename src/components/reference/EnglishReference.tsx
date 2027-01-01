import { Card } from 'antd'
import { useTranslation } from 'react-i18next'
import { Keyboard } from '../Keyboard'

export function EnglishReference() {
  const { t } = useTranslation()
  return (
    <Card title={t('english:fingerGuide.title')} size="small">
      <p>{t('english:fingerGuide.description')}</p>
      <Keyboard fingerGuide />
    </Card>
  )
}
