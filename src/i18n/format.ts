import { useTranslation } from 'react-i18next'
import { normalizeLanguage, type LanguageCode } from './index'

/** Formatting only: stored timestamps and statistics are never altered. */
export function formatNumber(value: number, lang: LanguageCode, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat(lang, { maximumFractionDigits }).format(value)
}

/** Takes a 0–100 value (as stored) and renders a localized percentage. */
export function formatPercent(value: number, lang: LanguageCode): string {
  return new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 }).format(value / 100)
}

export function formatDate(ts: number | string, lang: LanguageCode): string {
  const d = typeof ts === 'string' ? new Date(`${ts}T00:00:00`) : new Date(ts)
  return new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'short', day: 'numeric' }).format(d)
}

export function formatShortDate(ts: number | string, lang: LanguageCode): string {
  const d = typeof ts === 'string' ? new Date(`${ts}T00:00:00`) : new Date(ts)
  return new Intl.DateTimeFormat(lang, { month: 'numeric', day: 'numeric' }).format(d)
}

export function formatDateTime(ts: number, lang: LanguageCode): string {
  return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ts))
}

/** Hook bundling the formatters with the active language. */
export function useFormat() {
  const { i18n, t } = useTranslation()
  const lang = normalizeLanguage(i18n.language)
  return {
    lang,
    number: (v: number, digits = 1) => formatNumber(v, lang, digits),
    percent: (v: number) => formatPercent(v, lang),
    date: (ts: number | string) => formatDate(ts, lang),
    shortDate: (ts: number | string) => formatShortDate(ts, lang),
    dateTime: (ts: number) => formatDateTime(ts, lang),
    /** Duration in ms -> "3 分鐘" / "3 min"; sub-minute values show seconds. */
    duration: (ms: number) =>
      ms < 60000
        ? t('common:units.seconds', { count: Math.round(ms / 1000), value: formatNumber(Math.round(ms / 1000), lang, 0) })
        : t('common:units.minutes', { count: Math.round(ms / 6000) / 10, value: formatNumber(Math.round(ms / 6000) / 10, lang) }),
    minutes: (m: number) => t('common:units.minutes', { count: m, value: formatNumber(m, lang) }),
  }
}
