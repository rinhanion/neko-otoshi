import { defineConfig, devices } from '@playwright/test'

// 画面のテスト(e2e/)。wrangler dev で本番と同じ配信のしかたで起動して、スマホの大きさで遊ばせる
const PORT = 8791

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  reporter: 'list',
  // 1 ステージを最後まで遊ぶので長めにとる
  timeout: 300_000,
  use: {
    ...devices['Pixel 7'],
    baseURL: `http://localhost:${PORT}`,
    locale: 'ja-JP',
    trace: 'retain-on-failure',
    // 決まった場所のブラウザを使いたいときだけ、環境変数 PW_CHROMIUM にその場所を入れる
    launchOptions: { executablePath: process.env.PW_CHROMIUM || undefined },
  },
  webServer: {
    command: `wrangler dev --port ${PORT} --inspector-port 0`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
