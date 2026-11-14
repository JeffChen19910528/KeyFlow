import { expect, test, type Page } from '@playwright/test'

/** Localization end-to-end tests. A fresh browser context has no stored language, i.e. a new installation. */

async function pickLanguage(page: Page, testId: string, nativeName: string) {
  await page.getByTestId(testId).click()
  await page.locator('.ant-select-item-option', { hasText: nativeName }).click()
}

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test('new installations start in Traditional Chinese', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW')
  await expect(page.getByRole('heading', { name: '歡迎使用 KeyFlow' })).toBeVisible()
  for (const label of ['儀表板', '鍵盤監控', '英文打字', '注音輸入', '拼音輸入', '學習課程', '學習分析', '系統設定']) {
    await expect(page.getByRole('link', { name: label, exact: true })).toBeVisible()
  }
  await expect(page.getByTestId('privacy-notice')).toContainText('隱私權聲明')
  await expect(page.getByTestId('lang-select-header')).toContainText('繁體中文')
})

test('switching language updates the whole interface immediately and persists after refresh', async ({ page }) => {
  await page.goto('/settings')
  await expect(page.getByRole('heading', { name: '系統設定', exact: true })).toBeVisible()

  let reloaded = false
  page.on('load', () => (reloaded = true))
  await pickLanguage(page, 'lang-select-header', 'English')
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Keyboard Monitor' })).toBeVisible()
  await expect(page.getByTestId('lang-select-settings')).toContainText('English')
  expect(reloaded).toBe(false) // no page refresh was needed

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()

  // switch back using the selector on the Settings page
  await pickLanguage(page, 'lang-select-settings', '繁體中文')
  await expect(page.getByRole('heading', { name: '系統設定', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '系統設定', exact: true })).toBeVisible()
})

test('every page renders in Traditional Chinese, keeping learning content untouched', async ({ page }) => {
  await page.goto('/monitor')
  await expect(page.getByRole('heading', { name: '即時鍵盤監控' })).toBeVisible()
  await expect(page.getByTestId('monitor-start')).toHaveText('開始監控')

  await page.goto('/english')
  await expect(page.getByRole('heading', { name: '英文打字' })).toBeVisible()
  await page.getByTestId('lesson-en-b1').click()
  await expect(page.getByTestId('lesson-detail')).toContainText('基準列：左右手')
  await page.getByTestId('start-btn').click()
  await expect(page.getByTestId('target-text')).toHaveText('asdf jkl;') // English material stays English

  await page.goto('/zhuyin')
  await page.getByTestId('lesson-zy-b1').click()
  await expect(page.getByTestId('lesson-detail')).toContainText('聲母 ㄅ–ㄇ')
  await page.getByTestId('start-btn').click()
  await expect(page.getByTestId('target-text')).toHaveText('ㄅ')

  await page.goto('/pinyin')
  await expect(page.getByRole('heading', { name: '簡體中文拼音輸入' })).toBeVisible()
  await page.getByText('系統輸入法練習').click()
  await expect(page.getByText('系統輸入法的行為取決於您的作業系統與輸入法設定')).toBeVisible()

  await page.goto('/courses')
  await expect(page.getByRole('heading', { name: '學習課程' })).toBeVisible()
  await expect(page.getByTestId('course-english-beginner')).toContainText('初級')

  await page.goto('/analytics')
  await expect(page.getByTestId('analytics-empty')).toContainText('尚無練習紀錄')
  await expect(page.getByText('每日練習時間（分鐘）')).toBeVisible()

  await page.goto('/settings')
  await page.getByTestId('reset-btn').click()
  await expect(page.getByText('要清除所有練習資料嗎？')).toBeVisible()
})

test('Traditional Chinese practice session completes with localized results', async ({ page }) => {
  await page.goto('/zhuyin')
  await page.getByTestId('lesson-zy-b1').click()
  await page.getByTestId('start-btn').click()
  await page.getByTestId('typing-area').focus()
  const codes: Record<string, string> = { ㄅ: 'Digit1', ㄆ: 'KeyQ', ㄇ: 'KeyA', ㄈ: 'KeyZ' }
  for (let i = 0; i < 20 && !(await page.getByTestId('result-panel').isVisible()); i++) {
    const text = (await page.getByTestId('target-text').textContent()) ?? ''
    for (const ch of Array.from(text)) await page.keyboard.press(codes[ch])
  }
  await expect(page.getByText('課程完成！')).toBeVisible()
  await expect(page.getByTestId('result-panel')).toContainText('準確率')
})

test('language selector fits without horizontal scrolling at desktop, tablet and mobile widths', async ({ page }) => {
  for (const [name, width, height] of [['desktop', 1366, 800], ['tablet', 768, 900], ['mobile', 390, 800]] as const) {
    await page.setViewportSize({ width, height })
    for (const route of ['/', '/settings', '/monitor', '/zhuyin', '/analytics']) {
      await page.goto(route)
      const select = page.getByTestId('lang-select-header')
      await expect(select, `${name} ${route}`).toBeVisible()
      const box = await select.boundingBox()
      expect(box && box.x >= 0 && box.x + box.width <= width, `${name} ${route} selector inside viewport`).toBe(true)
      expect(await noHorizontalScroll(page), `${name} ${route} horizontal scroll`).toBe(true)
    }
    // zh-TW labels (default) and English labels both fit
    await page.goto('/settings')
    await pickLanguage(page, 'lang-select-header', 'English')
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
    expect(await noHorizontalScroll(page), `${name} english settings`).toBe(true)
    await pickLanguage(page, 'lang-select-header', '繁體中文')
    await expect(page.getByRole('heading', { name: '系統設定', exact: true })).toBeVisible()
  }
})
