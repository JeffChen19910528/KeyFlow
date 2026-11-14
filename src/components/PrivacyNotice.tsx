import { Alert } from 'antd'
import { useTranslation } from 'react-i18next'

export function PrivacyNotice({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  return (
    <Alert
      type="info"
      showIcon
      data-testid="privacy-notice"
      message={t('common:privacy.title')}
      description={
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>{t('common:privacy.monitoringScope')}</li>
          <li>{t('common:privacy.noOtherApps')}</li>
          {!compact && <li>{t('common:privacy.noServer')}</li>}
          <li>{t('common:privacy.localData')}</li>
          {!compact && <li>{t('common:privacy.excluded')}</li>}
          <li>{t('common:privacy.stopAnytime')}</li>
        </ul>
      }
    />
  )
}
