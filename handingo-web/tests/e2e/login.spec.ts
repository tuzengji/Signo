import { test, expect } from '@playwright/test'
import { freshPhone, passportLogin } from './support/signIn'

test('passport login: first visit asks for a nickname, later visits go straight in', async ({ page }) => {
  const phone = freshPhone()
  await page.addInitScript((value) => { (window as unknown as { __E2E_PHONE__: string }).__E2E_PHONE__ = value }, phone)

  // 没登录时，需要登录的页面和旧的注册地址都落到登录页
  await page.goto('/me')
  await page.waitForURL('/login')
  await page.goto('/register')
  await page.waitForURL('/login')

  // 点按钮走通行证，第一次来要起昵称
  await page.getByTestId('passport-login').click()
  await expect(page.getByTestId('nickname-input')).toBeVisible()
  await expect(page.getByText(`${phone.slice(0, 3)}****${phone.slice(7)}`)).toBeVisible()
  await page.getByTestId('register-submit').click()
  await expect(page.getByText('先起一个昵称')).toBeVisible()
  await page.getByTestId('nickname-input').fill('试林友')
  await page.getByTestId('register-submit').click()
  await page.waitForURL('/')

  await page.goto('/me')
  await expect(page.getByText('试林友').first()).toBeVisible()

  // 退出登录会同时退出通行证
  await page.getByTestId('logout').click()
  await page.waitForURL('/login')
  await expect(page.getByTestId('passport-login')).toBeVisible()
  const me = await (await page.request.get('/auth/api/me')).json()
  expect(me.authenticated).toBe(false)
  await page.goto('/me')
  await page.waitForURL('/login')

  // 同一个通行证再来，不再问昵称
  await passportLogin(page, phone)
  await page.goto('/login')
  await page.waitForURL('/')
  await page.goto('/me')
  await expect(page.getByText('试林友').first()).toBeVisible()
})

test('a handingo session stops working once the passport session is gone', async ({ page }) => {
  const phone = freshPhone()
  await passportLogin(page, phone)
  await page.goto('/login')
  await page.getByTestId('nickname-input').fill('云杉')
  await page.getByTestId('register-submit').click()
  await page.waitForURL('/')

  // 在别处退出通行证（这里直接调通行证的接口），手语多林国自己的 Cookie 还在
  expect((await page.request.post('/auth/api/logout', { data: {} })).ok()).toBeTruthy()
  await page.goto('/me')
  await page.waitForURL('/login')
  await expect(page.getByTestId('passport-login')).toBeVisible()
})
