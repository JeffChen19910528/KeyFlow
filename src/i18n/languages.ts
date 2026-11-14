/**
 * Language registry. A dependency-free leaf module so persistence, the store and the UI can all
 * validate a language without importing i18next or React.
 */
export const LANGUAGES = [
  { code: 'zh-TW', nativeName: '繁體中文' },
  { code: 'en-US', nativeName: 'English' },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']
export const DEFAULT_LANGUAGE: LanguageCode = 'zh-TW'

export function isSupportedLanguage(value: unknown): value is LanguageCode {
  return LANGUAGES.some((l) => l.code === value)
}

/** Any invalid or unavailable value falls back to the default language. */
export function normalizeLanguage(value: unknown): LanguageCode {
  return isSupportedLanguage(value) ? value : DEFAULT_LANGUAGE
}
