import { expect, test, type Page } from '@playwright/test'
import { enterStreet, openApp } from './helpers'

async function openRoadChip(page: Page, roadId: string, street: string) {
  const chip = page.locator(`[data-road-id="${roadId}"]`)
  await chip.scrollIntoViewIfNeeded()
  await chip.click()
  await expect(page.locator('.road-callout')).toContainText(street)
}

async function enterFocusedStreet(page: Page, city: string, street: string) {
  await enterStreet(page)
  await expect(page.locator('.street-meta')).toContainText(city)
  await expect(page.locator('.street-meta')).toContainText(street)
  await expect(page.locator('.street-canvas')).toBeVisible()
}

test.describe('Global Earth atlas', () => {
  test('region filters expose curated streets across continents and they open', async ({ page }) => {
    await openApp(page)

    await expect(page.getByRole('tab', { name: '全部' })).toBeVisible()
    await expect(page.locator('.road-chip')).toHaveCount(32)

    await page.getByRole('tab', { name: '欧洲' }).click()
    await openRoadChip(page, 'paris-marais', '玛黑区')
    await enterFocusedStreet(page, 'PARIS', '玛黑区')
    await page.getByRole('button', { name: '退出街区，返回地球' }).click()
    await expect(page.getByRole('heading', { name: '先选一条街，再走进人群。' })).toBeVisible()

    await page.getByRole('tab', { name: '美洲' }).click()
    await openRoadChip(page, 'nyc-williamsburg', 'Williamsburg')
    await enterFocusedStreet(page, 'NEW YORK', 'Williamsburg')
    await page.getByRole('button', { name: '退出街区，返回地球' }).click()

    await page.getByRole('tab', { name: '澳非' }).click()
    await openRoadChip(page, 'sydney-newtown', 'Newtown')
    await enterFocusedStreet(page, 'SYDNEY', 'Newtown')
    await page.getByRole('button', { name: '退出街区，返回地球' }).click()

    await page.getByRole('tab', { name: '亚洲' }).click()
    await openRoadChip(page, 'tokyo-shimokita', '下北泽')
    await enterFocusedStreet(page, 'TOKYO', '下北泽')
  })

  test('São Paulo and London chips remain selectable from the atlas strip', async ({ page }) => {
    await openApp(page)
    await page.getByRole('tab', { name: '美洲' }).click()
    await openRoadChip(page, 'saopaulo-madalena', 'Vila Madalena')
    await enterFocusedStreet(page, 'SÃO PAULO', 'Vila Madalena')
    await page.getByRole('button', { name: '退出街区，返回地球' }).click()

    await page.getByRole('tab', { name: '欧洲' }).click()
    await openRoadChip(page, 'london-soho', 'Soho')
    await enterFocusedStreet(page, 'LONDON', 'Soho')
  })

  test('clicking a non-beacon Earth spot still opens a playable street', async ({ page }) => {
    await openApp(page)
    const canvas = page.locator('.globe-canvas')
    await expect(canvas).toBeVisible()
    const box = await canvas.boundingBox()
    if (!box) throw new Error('globe canvas has no bounding box')

    const spots = [
      { x: 0.22, y: 0.42 },
      { x: 0.78, y: 0.42 },
      { x: 0.28, y: 0.58 },
      { x: 0.72, y: 0.58 },
      { x: 0.5, y: 0.28 },
      { x: 0.18, y: 0.5 },
      { x: 0.82, y: 0.5 },
      { x: 0.35, y: 0.33 },
      { x: 0.65, y: 0.33 },
    ]

    let openedLive = false
    for (const spot of spots) {
      await canvas.click({
        position: { x: Math.round(box.width * spot.x), y: Math.round(box.height * spot.y) },
      })
      const callout = page.locator('.road-callout')
      await expect(callout).toBeVisible()
      const text = await callout.innerText()
      if (/[0-9.]+°[NS]\s+[0-9.]+°[EW]/.test(text)) {
        openedLive = true
        break
      }
    }

    expect(openedLive, 'a non-beacon globe click should resolve to a live coordinate street').toBeTruthy()
    await enterStreet(page)
    await expect(page.locator('.street-canvas')).toBeVisible()
    await expect(page.locator('.street-meta')).toContainText(/°[NS]\s+[0-9.]+°[EW]/)
  })

  test('globe canvas labels show bilingual place names without local time', async ({ page }) => {
    await openApp(page)
    await expect(page.locator('.local-clock')).toContainText('08:00')
    await expect(page.locator('.local-clock')).toContainText('清晨')

    const canvas = page.locator('.globe-canvas')
    await expect(canvas).toBeVisible()
    await expect
      .poll(async () => canvas.getAttribute('data-globe-labels'))
      .toMatch(/东京 TOKYO/)

    const curatedLabels = (await canvas.getAttribute('data-globe-labels')) ?? ''
    expect(curatedLabels).not.toMatch(/\d{2}:\d{2}/)
    expect(curatedLabels).not.toMatch(/清晨|中午|下午|傍晚|夜晚/)
    expect(
      curatedLabels.split('|').every((label) => /[\u4e00-\u9fff]/.test(label) && /[A-Za-zÀ-ÿ]/.test(label)),
    ).toBeTruthy()

    await page.getByRole('button', { name: '放大' }).click()
    await page.getByRole('button', { name: '放大' }).click()
    await expect
      .poll(async () => canvas.getAttribute('data-globe-labels'))
      .toMatch(/东京 TOKYO/)
    const zoomedLabels = (await canvas.getAttribute('data-globe-labels')) ?? ''
    expect(zoomedLabels).not.toMatch(/\d{2}:\d{2}|清晨|中午|下午|傍晚|夜晚/)

    const box = await canvas.boundingBox()
    if (!box) throw new Error('globe canvas has no bounding box')
    const spots = [
      { x: 0.22, y: 0.42 },
      { x: 0.78, y: 0.42 },
      { x: 0.28, y: 0.58 },
      { x: 0.72, y: 0.58 },
      { x: 0.18, y: 0.5 },
      { x: 0.82, y: 0.5 },
    ]
    let liveLabel = ''
    for (const spot of spots) {
      await canvas.click({
        position: { x: Math.round(box.width * spot.x), y: Math.round(box.height * spot.y) },
      })
      const callout = page.locator('.road-callout')
      await expect(callout).toBeVisible()
      const text = await callout.innerText()
      if (/[0-9.]+°[NS]\s+[0-9.]+°[EW]/.test(text)) {
        const liveCity = (await page.locator('.road-chip.on strong').innerText()).trim()
        await expect
          .poll(async () => canvas.getAttribute('data-globe-labels'))
          .toContain(liveCity)
        liveLabel = (await canvas.getAttribute('data-globe-labels')) ?? ''
        expect(liveLabel).toMatch(new RegExp(`${liveCity} [A-Z][A-Z. ]+`))
        break
      }
    }
    expect(liveLabel, 'a live globe click should keep a bilingual region label').toBeTruthy()
    expect(liveLabel).not.toMatch(/\d{2}:\d{2}|清晨|中午|下午|傍晚|夜晚/)
    await expect(page.locator('.local-clock')).toBeVisible()
    await expect(page.locator('.local-clock')).toContainText(/清晨|中午|下午|傍晚|夜晚/)
  })

  test('double-clicking a focused beacon enters that street', async ({ page }) => {
    await openApp(page)
    await page.locator('[data-road-id="tokyo-shimokita"]').click()
    await expect(page.locator('.road-callout')).toContainText('下北泽')
    await page.clock.runFor(1600)
    await page.waitForTimeout(500)

    const canvas = page.locator('.globe-canvas')
    const box = await canvas.boundingBox()
    if (!box) throw new Error('globe canvas has no bounding box')
    await canvas.dblclick({
      position: { x: Math.round(box.width * 0.5), y: Math.round(box.height * 0.5) },
      delay: 40,
    })
    await page.clock.runFor(200)
    await expect(page.getByRole('button', { name: '退出街区，返回地球' })).toBeVisible()
    await expect(page.locator('.street-meta')).toContainText('TOKYO')
    await expect(page.locator('.street-meta')).toContainText('下北泽')
  })
})
