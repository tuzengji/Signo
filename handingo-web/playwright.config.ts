import { defineConfig } from '@playwright/test'

/* 登录走手语分社统一通行证，线上它和手语多林国在同一个域名下。
 * 测试时 3000 端口是通行证替身兼同域入口（tests/e2e/support/passport-stub.mjs），
 * 它把 /auth/ 以外的请求转给 3001 端口上的手语多林国开发服务。 */
const reuseExistingServer = !process.env.CI

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/support/warm-up.ts',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node tests/e2e/support/passport-stub.mjs',
      url: 'http://localhost:3000/auth/healthz',
      reuseExistingServer,
    },
    {
      command: 'pnpm exec next dev --webpack --port 3001',
      url: 'http://localhost:3001',
      env: { ...process.env, PASSPORT_URL: 'http://127.0.0.1:3000/auth' } as Record<string, string>,
      reuseExistingServer,
      timeout: 120_000,
    },
  ],
})
