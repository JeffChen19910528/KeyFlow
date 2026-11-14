import i18next, { type i18n as I18n } from 'i18next'
import { initReactI18next } from 'react-i18next'

import zhCommon from './locales/zh-TW/common.json'
import zhDashboard from './locales/zh-TW/dashboard.json'
import zhKeyboard from './locales/zh-TW/keyboard.json'
import zhEnglish from './locales/zh-TW/english.json'
import zhZhuyin from './locales/zh-TW/zhuyin.json'
import zhPinyin from './locales/zh-TW/pinyin.json'
import zhCourses from './locales/zh-TW/courses.json'
import zhAnalytics from './locales/zh-TW/analytics.json'
import zhSettings from './locales/zh-TW/settings.json'
import zhLessons from './locales/zh-TW/lessons.json'

import enCommon from './locales/en-US/common.json'
import enDashboard from './locales/en-US/dashboard.json'
import enKeyboard from './locales/en-US/keyboard.json'
import enEnglish from './locales/en-US/english.json'
import enZhuyin from './locales/en-US/zhuyin.json'
import enPinyin from './locales/en-US/pinyin.json'
import enCourses from './locales/en-US/courses.json'
import enAnalytics from './locales/en-US/analytics.json'
import enSettings from './locales/en-US/settings.json'
import enLessons from './locales/en-US/lessons.json'

import { DEFAULT_LANGUAGE, LANGUAGES, normalizeLanguage, type LanguageCode } from './languages'

// The language registry lives in ./languages (dependency-free); re-exported here for convenience.
export * from './languages'
export const NAMESPACES = [
  'common', 'dashboard', 'keyboard', 'english', 'zhuyin', 'pinyin', 'courses', 'analytics', 'settings', 'lessons',
] as const

export const resources = {
  'zh-TW': {
    common: zhCommon, dashboard: zhDashboard, keyboard: zhKeyboard, english: zhEnglish, zhuyin: zhZhuyin,
    pinyin: zhPinyin, courses: zhCourses, analytics: zhAnalytics, settings: zhSettings, lessons: zhLessons,
  },
  'en-US': {
    common: enCommon, dashboard: enDashboard, keyboard: enKeyboard, english: enEnglish, zhuyin: enZhuyin,
    pinyin: enPinyin, courses: enCourses, analytics: enAnalytics, settings: enSettings, lessons: enLessons,
  },
}

/** Only the app-wide instance binds to react-i18next; extra instances (e.g. in tests) stay isolated. */
export function createI18n(lng: unknown = DEFAULT_LANGUAGE, bindReact = false): I18n {
  const instance = i18next.createInstance()
  if (bindReact) instance.use(initReactI18next)
  void instance.init({
    resources,
    lng: normalizeLanguage(lng),
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: LANGUAGES.map((l) => l.code),
    ns: [...NAMESPACES],
    defaultNS: 'common',
    interpolation: { escapeValue: false }, // React already escapes
    initAsync: false,
    react: { useSuspense: false },
  })
  return instance
}

export const i18n = createI18n(DEFAULT_LANGUAGE, true)

export async function setLanguage(value: unknown): Promise<LanguageCode> {
  const lng = normalizeLanguage(value)
  if (i18n.language !== lng) await i18n.changeLanguage(lng)
  if (typeof document !== 'undefined') document.documentElement.lang = lng
  return lng
}
