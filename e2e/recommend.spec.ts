import { expect, test } from '@playwright/test'
import { openApp, readTicketCount } from './helpers'

test.describe('我要推荐 core flow', () => {
  test('pick a song, compose a multi-modal reason, earn +1 ticket', async ({ page }) => {
    await openApp(page)
    await page.getByRole('button', { name: '我', exact: true }).click()
    const ticketsBefore = await readTicketCount(page)

    await page.getByRole('button', { name: '我要推荐' }).click()
    await expect(page.locator('.recommend-sheet')).toBeVisible()
    await expect(page.locator('.playlist-row.on')).toBeVisible()

    const songTitle = (await page.locator('.playlist-row.on strong').innerText()).replace(/^\s+/, '').trim()
    expect(songTitle.length).toBeGreaterThan(0)

    await page.locator('.recommend-cta').click()
    await expect(page.getByText('推荐理由')).toBeVisible()
    await expect(page.getByPlaceholder('写一句为什么推荐这首歌…')).toBeVisible()

    const voice = page.getByRole('button', { name: '语音写入理由' })
    await expect(voice).toBeVisible()
    await voice.click()
    await expect(page.locator('.recommend-composer')).toBeVisible()

    const canvas = page.locator('.sketch-canvas')
    await expect(canvas).toBeVisible()
    const canvasBox = await canvas.boundingBox()
    if (!canvasBox) throw new Error('handwriting canvas has no box')
    await canvas.hover({ position: { x: 24, y: 24 } })
    await page.mouse.move(canvasBox.x + 24, canvasBox.y + 24)
    await page.mouse.down()
    await page.mouse.move(canvasBox.x + 96, canvasBox.y + 64, { steps: 8 })
    await page.mouse.up()
    await expect(page.getByRole('button', { name: '撤销' })).toBeEnabled()

    await page.getByPlaceholder('写一句为什么推荐这首歌…').fill('这段适合走路时把音量开小。')
    await page.getByRole('button', { name: '送出推荐' }).click()

    await expect(page.getByRole('button', { name: '我', exact: true })).toBeVisible()
    await expect.poll(() => readTicketCount(page)).toBe(ticketsBefore + 1)
    await expect(page.locator('.category-box.on')).toContainText('我推荐的')
    await expect(page.locator('.playlist')).toContainText(songTitle)
  })
})
