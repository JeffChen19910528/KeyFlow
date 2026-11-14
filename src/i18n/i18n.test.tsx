import { beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import {
  DEFAULT_LANGUAGE, LANGUAGES, NAMESPACES, createI18n, i18n, isSupportedLanguage, normalizeLanguage, resources, setLanguage,
} from './index'
import { formatDate, formatNumber, formatPercent } from './format'
import { DEFAULT_PREFS, db, loadPrefs, resetAll, savePref } from '../db/db'
import { useApp } from '../store/app'
import { ALL_LESSONS } from '../data'
import App from '../App'

type Tree = { [k: string]: string | Tree }

/** Flatten a locale tree to dotted keys; plural variants (_one/_other/...) collapse to their base key. */
function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(tree)) {
    if (typeof v === 'string') out[(prefix + k).replace(/_(zero|one|two|few|many|other)$/, '')] = v
    else Object.assign(out, flatten(v, `${prefix}${k}.`))
  }
  return out
}

const keysOf = (lng: keyof typeof resources, ns: (typeof NAMESPACES)[number]) =>
  flatten(resources[lng][ns] as unknown as Tree)

// Raw source of every non-test module, used to verify that each literal t('ns:key') has a translation.
const sources = import.meta.glob(['../**/*.{ts,tsx}', '!../**/*.test.*', '!../i18n/locales/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

beforeEach(async () => {
  await resetAll(true)
  useApp.setState({ prefs: DEFAULT_PREFS, sessions: [], progress: [], loaded: false })
})

describe('language defaults and fallback', () => {
  it('defaults to Traditional Chinese for new installations', async () => {
    expect(DEFAULT_LANGUAGE).toBe('zh-TW')
    expect(DEFAULT_PREFS.language).toBe('zh-TW')
    expect((await loadPrefs()).language).toBe('zh-TW')
    const fresh = createI18n()
    expect(fresh.language).toBe('zh-TW')
    expect(fresh.t('common:nav.dashboard')).toBe('儀表板')
  })

  it('falls back to zh-TW for invalid or unavailable languages', async () => {
    for (const bad of ['fr-FR', 'xx', '', null, undefined, 42, 'zh-CN']) expect(normalizeLanguage(bad)).toBe('zh-TW')
    expect(isSupportedLanguage('en-US')).toBe(true)
    expect(createI18n('de-DE').language).toBe('zh-TW')
    await db.prefs.put({ key: 'language', value: 'klingon' })
    expect((await loadPrefs()).language).toBe('zh-TW')
    await setLanguage('nonsense')
    expect(i18n.language).toBe('zh-TW')
  })

  it('offers both languages with native names', () => {
    expect(LANGUAGES.map((l) => l.nativeName)).toEqual(['繁體中文', 'English'])
  })
})

describe('language switching and persistence', () => {
  it('switches between zh-TW and en-US', async () => {
    await setLanguage('zh-TW')
    expect(i18n.t('common:nav.settings')).toBe('系統設定')
    await setLanguage('en-US')
    expect(i18n.t('common:nav.settings')).toBe('Settings')
    expect(document.documentElement.lang).toBe('en-US')
    await setLanguage('zh-TW')
    expect(document.documentElement.lang).toBe('zh-TW')
  })

  it('uses the required Traditional Chinese navigation labels', () => {
    const t = createI18n('zh-TW').t
    expect(['dashboard', 'monitor', 'english', 'zhuyin', 'pinyin', 'courses', 'analytics', 'settings'].map((k) => t(`common:nav.${k}`))).toEqual([
      '儀表板', '鍵盤監控', '英文打字', '注音輸入', '拼音輸入', '學習課程', '學習分析', '系統設定',
    ])
  })

  it('handles plurals and interpolation', () => {
    const en = createI18n('en-US').t
    expect(en('settings:data.description', { count: 1 })).toContain('1 practice session stored')
    expect(en('settings:data.description', { count: 3 })).toContain('3 practice sessions stored')
    expect(createI18n('zh-TW').t('settings:data.description', { count: 3 })).toContain('3 筆練習紀錄')
  })

  it('persists the selected language across a simulated refresh', async () => {
    await useApp.getState().init()
    expect(useApp.getState().prefs.language).toBe('zh-TW')
    await useApp.getState().setPref('language', 'en-US')
    // "refresh": drop in-memory state and reload from IndexedDB
    useApp.setState({ prefs: DEFAULT_PREFS, loaded: false })
    db.close()
    await db.open()
    await useApp.getState().init()
    expect(useApp.getState().prefs.language).toBe('en-US')
  })

  it('keeps the language when all data is reset, and never stores an invalid one', async () => {
    await useApp.getState().init()
    await useApp.getState().setPref('language', 'en-US')
    await useApp.getState().reset()
    expect(useApp.getState().prefs.language).toBe('en-US')
    expect((await loadPrefs()).language).toBe('en-US')
    await useApp.getState().setPref('language', 'bogus' as never)
    expect(useApp.getState().prefs.language).toBe('zh-TW')
  })

  it('does not alter other stored preferences when changing language', async () => {
    await savePref('dailyGoalMin', 33)
    await useApp.getState().init()
    await useApp.getState().setPref('language', 'en-US')
    expect((await loadPrefs()).dailyGoalMin).toBe(33)
  })
})

describe('translation completeness', () => {
  it.each(NAMESPACES)('namespace "%s" has identical keys in zh-TW and en-US', (ns) => {
    const zh = Object.keys(keysOf('zh-TW', ns)).sort()
    const en = Object.keys(keysOf('en-US', ns)).sort()
    expect(zh).toEqual(en)
  })

  it('has no empty translations', () => {
    for (const lng of ['zh-TW', 'en-US'] as const)
      for (const ns of NAMESPACES)
        for (const [k, v] of Object.entries(keysOf(lng, ns))) expect(v.trim(), `${lng}/${ns}/${k}`).not.toBe('')
  })

  it('every literal t("ns:key") used in the source exists in both languages', () => {
    const re = /\bt\(\s*(['"])([a-z]+):([A-Za-z0-9_.]+)\1/g
    const missing: string[] = []
    let found = 0
    for (const [f, code] of Object.entries(sources)) {
      for (const m of code.matchAll(re)) {
        found++
        for (const lng of ['zh-TW', 'en-US'] as const) {
          if (!(m[3] in keysOf(lng, m[2] as (typeof NAMESPACES)[number]))) missing.push(`${lng}: ${m[2]}:${m[3]} (${f})`)
        }
      }
    }
    expect(found).toBeGreaterThan(100)
    expect(missing).toEqual([])
  })

  it('every lesson has localized title, description and instructions in both languages', () => {
    for (const lng of ['zh-TW', 'en-US'] as const) {
      const keys = keysOf(lng, 'lessons')
      for (const l of ALL_LESSONS) {
        for (const field of ['title', 'description', 'instructions']) expect(keys, `${lng} ${l.id}.${field}`).toHaveProperty(`${l.id}.${field}`)
      }
    }
  })

  it('en-US lesson text matches the original lesson datasets', () => {
    const en = keysOf('en-US', 'lessons')
    for (const l of ALL_LESSONS) {
      expect(en[`${l.id}.title`]).toBe(l.title)
      expect(en[`${l.id}.description`]).toBe(l.description)
      expect(en[`${l.id}.instructions`]).toBe(l.instructions)
    }
  })

  it('zh-TW interface text uses Traditional characters, not Simplified', () => {
    const simplified = /[这个们为产从东么习书买应无时电离经开关兴写声发对点网软户设数据认让没还进过运动种说请问学键盘简语项类档储复单击读载错误区页]/
    for (const ns of NAMESPACES)
      for (const [k, v] of Object.entries(keysOf('zh-TW', ns))) {
        if (k.startsWith('prompts.')) continue // Simplified Chinese exercise content is intentional
        expect(v, `${ns}.${k}`).not.toMatch(simplified)
      }
  })

  it('zh-TW uses Taiwan terminology', () => {
    const mainland = /用户|设置|数据|网络|软件|默认|文件|保存|信息|鼠标|视频/
    for (const ns of NAMESPACES)
      for (const [k, v] of Object.entries(keysOf('zh-TW', ns))) expect(v, `${ns}.${k}`).not.toMatch(mainland)
  })

  it('keeps real learning symbols untouched in zh-TW lessons', () => {
    const zh = keysOf('zh-TW', 'lessons')
    expect(zh['zy-b1.title']).toContain('ㄅ–ㄇ')
    expect(zh['py-b3.description']).toBe('mā má mǎ mà ma')
  })
})

describe('formatting', () => {
  it('formats numbers, percentages and dates per language without changing values', () => {
    expect(formatNumber(1234.5, 'en-US')).toBe('1,234.5')
    expect(formatPercent(95.5, 'en-US')).toBe('95.5%')
    expect(formatPercent(95.5, 'zh-TW')).toBe('95.5%')
    const ts = new Date(2026, 10, 14, 12).getTime()
    expect(formatDate(ts, 'en-US')).toContain('Nov')
    expect(formatDate(ts, 'zh-TW')).toContain('11月')
    expect(formatDate('2026-11-14', 'zh-TW')).toContain('14')
  })
})

describe('UI language switching without reload', () => {
  it('renders in zh-TW by default, then switches the whole UI to English and back', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: '歡迎使用 KeyFlow' })).toBeInTheDocument()
    expect(screen.getAllByText('鍵盤監控').length).toBeGreaterThan(0)
    expect(document.documentElement.lang).toBe('zh-TW')
    expect(screen.getByTestId('lang-select-header')).toHaveTextContent('繁體中文')

    await act(async () => { await useApp.getState().setPref('language', 'en-US') })
    expect(await screen.findByRole('heading', { name: 'Welcome to KeyFlow' })).toBeInTheDocument()
    expect(screen.getAllByText('Keyboard Monitor').length).toBeGreaterThan(0)
    expect(screen.getByTestId('lang-select-header')).toHaveTextContent('English')

    await act(async () => { await useApp.getState().setPref('language', 'zh-TW') })
    await waitFor(() => expect(screen.getByRole('heading', { name: '歡迎使用 KeyFlow' })).toBeInTheDocument())
  })

  it('shows the language selector on the Settings page too', async () => {
    render(<MemoryRouter initialEntries={['/settings']}><App /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: '系統設定' })).toBeInTheDocument()
    expect(screen.getByTestId('lang-select-header')).toBeInTheDocument()
    expect(screen.getByTestId('lang-select-settings')).toHaveTextContent('繁體中文')
  })
})
