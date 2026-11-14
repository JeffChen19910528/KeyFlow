import { Select } from 'antd'
import { useTranslation } from 'react-i18next'
import { LANGUAGES, normalizeLanguage } from '../i18n'
import { useApp } from '../store/app'

/** Language names are always shown in their native form. */
export function LanguageSelect({ testId, width = 130 }: { testId: string; width?: number }) {
  const { t } = useTranslation()
  const language = useApp((s) => s.prefs.language)
  const setPref = useApp((s) => s.setPref)
  return (
    <Select
      value={normalizeLanguage(language)}
      onChange={(v) => void setPref('language', v)}
      options={LANGUAGES.map((l) => ({ value: l.code, label: l.nativeName }))}
      style={{ width, maxWidth: '100%' }}
      aria-label={t('common:language.label')}
      data-testid={testId}
      popupMatchSelectWidth={false}
    />
  )
}
