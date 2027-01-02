import { expect, type Page } from '@playwright/test'

/** 东京下北泽 08:00 清晨 → swiss。默认聚焦街道时区是 Asia/Tokyo。 */
export const TOKYO_MORNING = new Date('2027-01-01T23:00:00.000Z')
/** 东京下北泽 22:00 夜晚 → obsidian。 */
export const TOKYO_NIGHT = new Date('2027-01-02T13:00:00.000Z')

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

export async function stubExternalNetwork(page: Page) {
  await page.route('https://itunes.apple.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ resultCount: 0, results: [] }),
    })
  })
  await page.route(/https:\/\/([a-z0-9-]+\.)*mzstatic\.com\//, async (route) => {
    await route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG })
  })
  await page.route(/https:\/\/audio(-ssl)?\.itunes\.apple\.com\//, async (route) => {
    await route.abort()
  })
}

export async function openApp(page: Page, time: Date = TOKYO_MORNING) {
  await stubExternalNetwork(page)
  await page.addInitScript(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.clock.install({ time })
  await page.goto('./')
  await expect(page.getByText('MUSIC ROAD')).toBeVisible()
  await page.clock.runFor(800)
}

export async function enterStreet(page: Page) {
  await page.getByRole('button', { name: '进入街区 / ENTER ROAD' }).click()
  await expect(page.getByRole('button', { name: '退出街区，返回地球' })).toBeVisible()
  await expect(page.locator('.street-canvas')).toBeVisible()
  await page.clock.runFor(600)
}

export async function patFirstPasserby(page: Page) {
  const canvas = page.locator('.street-canvas')
  await expect(canvas).toBeVisible()
  const box = await canvas.boundingBox()
  if (!box) throw new Error('street canvas has no bounding box')

  const xs = [0.18, 0.34, 0.5, 0.66, 0.82]
  const ys = [0.52, 0.62, 0.72, 0.82, 0.92]
  for (const y of ys) {
    for (const x of xs) {
      await canvas.dblclick({
        position: { x: Math.round(box.width * x), y: Math.round(box.height * y) },
        delay: 40,
      })
      const card = page.locator('.greet-card')
      if (await card.isVisible().catch(() => false)) {
        await expect(card).toHaveCSS('opacity', '1')
        return
      }
    }
  }
  throw new Error('double-tap did not open a street pat card')
}

export function parseCssAlpha(color: string): number {
  const slash = color.match(/\/\s*([0-9]*\.?[0-9]+)\s*\)/)
  if (slash) return Number(slash[1])
  const rgba = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/)
  if (rgba) return rgba[4] == null ? 1 : Number(rgba[4])
  if (color === 'transparent') return 0
  return 1
}

export async function readTicketCount(page: Page): Promise<number> {
  const raw = await page.locator('.ticket strong').innerText()
  return Number(raw)
}

export async function assertNoBottleCopy(page: Page) {
  const text = await page.locator('body').innerText()
  expect(text, 'UI must not contain 漂流瓶/瓶子').not.toMatch(/漂流瓶|瓶子/)
}
