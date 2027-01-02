import { expect, test } from '@playwright/test'
import { TOKYO_MORNING, TOKYO_NIGHT, openApp } from './helpers'

test.describe('Home / Earth globe and local-time modes', () => {
  test('morning swiss theme, live clock, no manual A/B/C switcher, ticket rules', async ({ page }) => {
    await openApp(page, TOKYO_MORNING)

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'swiss')
    await expect(page.locator('.local-clock')).toContainText('08:00')
    await expect(page.locator('.local-clock')).toContainText('清晨')
    await expect(page.getByRole('heading', { name: '先选一条街，再走进人群。' })).toBeVisible()
    await expect(page.getByRole('button', { name: '进入街区 / ENTER ROAD' })).toBeVisible()

    await expect(page.getByRole('button', { name: /^[ABC]$/ })).toHaveCount(0)
    await expect(page.locator('[data-theme-toggle], .theme-toggle, .theme-switch')).toHaveCount(0)
    await expect(page.getByText(/Mode\s*[ABC]|主题\s*[ABC]/)).toHaveCount(0)

    await page.getByRole('button', { name: /点评券/ }).click()
    const rules = page.getByRole('dialog', { name: '听歌规则' })
    await expect(rules).toBeVisible()
    await expect(rules).toContainText('拍路人听歌 · -1 券')
    await expect(rules).toContainText('评完夯 / 拉 · 解锁下一首')
    await expect(rules).toContainText('推荐一首歌 · +1 券')
    await expect(rules.locator('p')).toHaveCount(3)
  })

  test('night obsidian theme renders a distinct local-time clock badge', async ({ page }) => {
    await openApp(page, TOKYO_NIGHT)

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'obsidian')
    await expect(page.locator('.local-clock')).toContainText('22:00')
    await expect(page.locator('.local-clock')).toContainText('夜晚')
    await expect(page.getByRole('button', { name: /^[ABC]$/ })).toHaveCount(0)

    const paper = await page.locator('.app-frame').evaluate((node) => getComputedStyle(node).backgroundColor)
    expect(paper).not.toBe('rgb(244, 244, 242)')
  })
})
