import { expect, test } from '@playwright/test'
import { assertNoBottleCopy, openApp } from './helpers'

test.describe('Collection skiper24 list', () => {
  test('category pills, cover-driven backdrop switch, detail drawer copy', async ({ page }) => {
    await openApp(page)
    await page.getByRole('button', { name: '我', exact: true }).click()

    const pills = page.locator('.category-row .category-box')
    await expect(pills).toHaveCount(3)
    await expect(pills.nth(0)).toContainText('我推荐的')
    await expect(pills.nth(1)).toContainText('我点夯的')
    await expect(pills.nth(2)).toContainText('我点拉的')

    const pillTops = await pills.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().top))
    expect(Math.max(...pillTops) - Math.min(...pillTops)).toBeLessThan(2)

    const firstSong = page.locator('.playlist-row').nth(0)
    const secondSong = page.locator('.playlist-row').nth(1)
    await expect(firstSong).toBeVisible()
    await expect(secondSong).toBeVisible()
    await expect(firstSong).toHaveClass(/on/)

    const readBackdrop = () =>
      page.locator('.collection').evaluate((node) => getComputedStyle(node).backgroundColor)

    const firstColor = await readBackdrop()
    expect(firstColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(firstColor).not.toBe('transparent')

    await secondSong.locator('.playlist-main').click()
    await expect(secondSong).toHaveClass(/on/)
    await expect.poll(readBackdrop).not.toBe(firstColor)

    await secondSong.locator('.playlist-main').click()
    const drawer = page.getByRole('dialog', { name: /详情/ })
    await expect(drawer).toBeVisible()
    await expect(drawer.getByText('沿途评价')).toBeVisible()
    await expect(drawer.getByRole('button', { name: '永久删除' })).toBeVisible()
    await assertNoBottleCopy(page)
  })
})
