import { expect, test } from '@playwright/test'

// window.NK はテスト用の入り口。ステージを作るときに使った「解ける手順」(seq)を読める
declare global {
  interface Window {
    NK: { S: { seq: { col: number }[]; slots: unknown[]; drops: unknown[] } }
  }
}

test('PWA の設定とアイコンが配信される', async ({ request }) => {
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.ok()).toBeTruthy()
  expect((await manifest.json()).name).toBe('ねこおとし')
  for (const path of ['/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/icon.svg']) {
    expect((await request.get(path)).ok(), path).toBeTruthy()
  }
})

test('メニューからステージ 1 を始めて、解ける手順どおりに遊ぶとクリアできる', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('.card h2')).toHaveText('ねこおとし')
  await page.locator('.lv button[data-lv="0"]').click()

  const seq = await page.evaluate(() => window.NK.S.seq.map((s) => s.col))
  for (const col of seq) {
    // 前の猫が落とし終わって座布団が空くのを待ってから、次の列をタップする
    await page.waitForFunction(() => window.NK.S.slots.length === 0 && window.NK.S.drops.length === 0)
    await page.locator(`.col[data-c="${col}"] .blk.front`).click()
  }
  await expect(page.getByRole('heading', { name: '机がからっぽ！' })).toBeVisible({ timeout: 30_000 })
  expect(errors).toEqual([])
})

test('座布団が埋まっているときは、それ以上タップしても入らない', async ({ page }) => {
  await page.goto('/')
  await page.locator('.lv button[data-lv="0"]').click()
  // 5 つの座布団が埋まるまで、手前のブロックを次々にタップする
  for (let i = 0; i < 8; i++) {
    await page.locator('.blk.front').first().click()
  }
  expect(await page.evaluate(() => window.NK.S.slots.length)).toBeLessThanOrEqual(5)
})
