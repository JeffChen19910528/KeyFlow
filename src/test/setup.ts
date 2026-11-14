import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { beforeEach } from 'vitest'
import { i18n } from '../i18n'

// jsdom lacks these browser APIs, which Ant Design layout components and Recharts use.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false, media: query, onchange: null,
    addListener: () => {}, removeListener: () => {},
    addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}
if (typeof window !== 'undefined' && !('ResizeObserver' in window)) {
  ;(window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

// The app defaults to zh-TW. Pre-existing component tests assert English copy, so they run in en-US;
// language defaults and switching are covered explicitly in src/i18n/i18n.test.tsx.
beforeEach(async () => {
  await i18n.changeLanguage('en-US')
})
