import { expect, type Page } from '@playwright/test'

/** 每次运行用不同的手机号，避免和上一次留在开发库里的账号撞上。 */
export function freshPhone(): string {
  const tail = (Date.now() % 1e7).toString().padStart(7, '0') + Math.floor(Math.random() * 10)
  return `139${tail}`
}

/** 在通行证替身里登录（见 passport-stub.mjs），不经过登录框。 */
export async function passportLogin(page: Page, phone: string) {
  const res = await page.request.post('/auth/api/test-login', { data: { phone } })
  expect(res.ok()).toBeTruthy()
}

/** 新用户：通行证登录后在手语多邻国起一个昵称，落到首页。 */
export async function signUp(page: Page, phone: string, nickname: string) {
  await passportLogin(page, phone)
  await page.goto('/login')
  await page.getByTestId('nickname-input').fill(nickname)
  await page.getByTestId('register-submit').click()
  await page.waitForURL('/')
}
