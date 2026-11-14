import { expect, test, type Page } from '@playwright/test'
import { ZHUYIN_MAP } from '../src/engine/zhuyin'

/**
 * Browser-simulation tests. They drive real keyboard events in Chromium.
 * Tests that need an actual operating-system IME cannot run here: the System IME
 * mode is covered only by simulated composition events (see src/components/TypingSession.test.tsx).
 */

// The app defaults to Traditional Chinese. These V1 flows assert English copy, so every test first
// switches the interface to English through the real header language selector.
test.beforeEach(async ({ page }) => {
  await page.goto('/settings')
  await page.getByTestId('lang-select-header').click()
  await page.locator('.ant-select-item-option', { hasText: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
})

const SYMBOL_TO_CODE = Object.fromEntries(Object.entries(ZHUYIN_MAP).map(([c, s]) => [s, c]))

async function startLesson(page: Page, route: string, lessonId: string) {
  await page.goto(route)
  await page.getByTestId(`lesson-${lessonId}`).click()
  await page.getByTestId('start-btn').click()
  await expect(page.getByTestId('typing-area')).toBeVisible()
  await page.getByTestId('typing-area').focus()
}

async function typeAllText(page: Page) {
  for (let i = 0; i < 20; i++) {
    if (await page.getByTestId('result-panel').isVisible()) return
    const text = (await page.getByTestId('target-text').textContent()) ?? ''
    await page.keyboard.type(text)
  }
}

async function typeAllZhuyin(page: Page) {
  for (let i = 0; i < 20; i++) {
    if (await page.getByTestId('result-panel').isVisible()) return
    const text = (await page.getByTestId('target-text').textContent()) ?? ''
    for (const ch of Array.from(text)) await page.keyboard.press(SYMBOL_TO_CODE[ch])
  }
}

test('1. opens the dashboard with working navigation', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Welcome to KeyFlow' })).toBeVisible()
  await expect(page.getByTestId('privacy-notice')).toBeVisible()
  for (const [label, heading] of [
    ['Keyboard Monitor', 'Live Keyboard Monitor'],
    ['English Typing', 'English Typing'],
    ['Courses', 'Learning Courses'],
    ['Analytics', 'Analytics'],
    ['Settings', 'Settings'],
  ]) {
    await page.getByRole('link', { name: label }).first().click()
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  }
})

test('2-3. starts and completes an English exercise', async ({ page }) => {
  await startLesson(page, '/english', 'en-b1')
  await expect(page.getByTestId('keyboard')).toBeVisible()
  await page.keyboard.type('a')
  await expect(page.getByTestId('target-text').locator('[data-state="correct"]')).toHaveCount(1)
  await page.keyboard.type('x') // wrong key is highlighted
  await expect(page.getByTestId('target-text').locator('[data-state="incorrect"]')).toHaveCount(1)
  await page.keyboard.press('Backspace')
  await typeAllText(page)
  await expect(page.getByTestId('result-panel')).toBeVisible()
  await expect(page.getByTestId('res-accuracy')).toBeVisible()
  await expect(page.getByTestId('res-wpm')).toBeVisible()
})

test('4. starts Zhuyin practice and completes a lesson in simulated mode', async ({ page }) => {
  await startLesson(page, '/zhuyin', 'zy-b1')
  await expect(page.getByTestId('target-text')).toContainText('ㄅ')
  await expect(page.locator('[data-code="Digit1"]')).toContainText('ㄅ') // Zhuyin keyboard overlay
  await typeAllZhuyin(page)
  await expect(page.getByText('Lesson complete!')).toBeVisible()
})

test('5. starts Pinyin practice and completes a lesson in simulated mode', async ({ page }) => {
  await startLesson(page, '/pinyin', 'py-b1')
  await typeAllText(page)
  await expect(page.getByText('Lesson complete!')).toBeVisible()
})

test('6. shows an empty analytics state, then real stats', async ({ page }) => {
  await page.goto('/analytics')
  await expect(page.getByTestId('analytics-empty')).toBeVisible()
  await startLesson(page, '/english', 'en-b1')
  await typeAllText(page)
  await expect(page.getByTestId('result-panel')).toBeVisible()
  await page.getByRole('link', { name: 'Analytics' }).first().click()
  await expect(page.getByTestId('analytics-empty')).toHaveCount(0)
  await expect(page.getByTestId('stat-lessons').locator('.ant-statistic-content-value')).toHaveText('1')
})

test('7-8. changes settings and verifies progress and settings persist after refresh', async ({ page }) => {
  await page.goto('/settings')
  await page.locator('label.ant-radio-button-wrapper', { hasText: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await startLesson(page, '/english', 'en-b1')
  await typeAllText(page)
  await expect(page.getByText('Lesson complete!')).toBeVisible()
  // Wait until the save has landed (in-app navigation, no reload) so the refresh below tests persistence, not timing.
  await page.getByRole('link', { name: 'Courses' }).first().click()
  await expect(page.getByTestId('start-en-b2')).toBeEnabled()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.goto('/courses')
  await expect(page.getByTestId('start-en-b2')).toBeEnabled() // unlocked by persisted progress
  await page.getByRole('tab', { name: 'Completed history' }).click()
  await expect(page.getByTestId('completed-history')).toContainText('Home Row: Left & Right')

  await page.goto('/settings')
  await page.getByTestId('reset-btn').click()
  await page.getByTestId('reset-confirm').click()
  await expect(page.getByText('All local data has been erased.')).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.goto('/courses')
  await expect(page.getByTestId('start-en-b2')).toBeDisabled()
})

test('keyboard monitor: start/stop, physical vs logical keys, password exclusion', async ({ page }) => {
  await page.goto('/monitor')
  await page.getByTestId('monitor-start').click()
  await expect(page.getByTestId('monitor-panel')).toBeFocused()
  await page.keyboard.down('Shift')
  await page.keyboard.press('KeyA')
  await expect(page.getByTestId('cur-code')).toHaveText('KeyA')
  await expect(page.getByTestId('cur-key')).toHaveText('A')
  await expect(page.locator('[data-code="ShiftLeft"]')).toHaveAttribute('data-pressed', 'true')
  await page.keyboard.up('Shift')
  await expect(page.locator('[data-code="ShiftLeft"]')).toHaveAttribute('data-pressed', 'false')

  await page.getByTestId('monitor-password').focus()
  await page.keyboard.type('secret')
  await expect(page.getByTestId('monitor-history')).not.toContainText('KeyS')

  await page.getByTestId('monitor-clear').click()
  await expect(page.getByTestId('cur-code')).toHaveText('—')
  await page.getByTestId('monitor-stop').click()
  await expect(page.getByTestId('monitor-status')).toHaveText('Stopped')
  await page.getByTestId('monitor-panel').focus()
  await page.keyboard.press('KeyB')
  await expect(page.getByTestId('cur-code')).toHaveText('—')
})
