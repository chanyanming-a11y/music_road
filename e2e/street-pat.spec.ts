import { expect, test } from '@playwright/test'
import { enterStreet, openApp, parseCssAlpha, patFirstPasserby } from './helpers'

test.describe('Street pat card legibility', () => {
  test('frosted pat card stays opaque and action buttons are not clipped', async ({ page }) => {
    await openApp(page)
    await enterStreet(page)
    await patFirstPasserby(page)

    const card = page.locator('.greet-card')
    await expect(card).toBeVisible()
    await expect(card.getByText(/拍一拍/)).toBeVisible()

    const overlay = await card.evaluate((node) => {
      const style = getComputedStyle(node)
      return {
        backgroundColor: style.backgroundColor,
        backdropFilter: style.backdropFilter || style.getPropertyValue('-webkit-backdrop-filter'),
        overlayBlur: getComputedStyle(document.documentElement).getPropertyValue('--overlay-blur'),
        opacity: style.opacity,
      }
    })
    expect(parseCssAlpha(overlay.backgroundColor)).toBeGreaterThanOrEqual(0.85)
    expect(overlay.overlayBlur).toMatch(/blur\(24px\)/)
    expect(overlay.backdropFilter).toMatch(/blur\(/)
    expect(Number(overlay.opacity)).toBeGreaterThanOrEqual(0.99)

    const viewport = page.viewportSize()
    if (!viewport) throw new Error('missing viewport')

    const buttons = card.locator('button')
    const count = await buttons.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i += 1) {
      const button = buttons.nth(i)
      if (!(await button.isVisible())) continue
      const box = await button.boundingBox()
      expect(box, `pat card button ${i} should have a box`).toBeTruthy()
      expect(box!.y).toBeGreaterThanOrEqual(0)
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height - 4)
    }

    const cardBox = await card.boundingBox()
    expect(cardBox).toBeTruthy()
    expect(viewport.height - (cardBox!.y + cardBox!.height)).toBeGreaterThanOrEqual(12)
  })
})
