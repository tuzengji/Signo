import { test, expect } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

test('profile: default pixel-cat avatar, then change avatar, nickname and bio', async ({ page, browser }) => {
  await signUp(page, freshPhone(), '小林')

  // 新用户的默认头像是橘色的像素猫，没有签名
  await page.goto('/me')
  await expect(page.locator('.profile .avatar')).toHaveAttribute('data-avatar', 'orange')
  await expect(page.getByTestId('me-bio')).toHaveCount(0)

  // 改头像、昵称和签名
  await page.getByTestId('me-edit').click()
  await page.waitForURL('/me/edit')
  await expect(page.getByTestId('avatar-orange')).toHaveAttribute('aria-pressed', 'true')
  await page.getByTestId('avatar-black').click()
  await page.getByTestId('profile-nickname').fill('林间小猫')
  await page.getByTestId('profile-bio').fill('每天学会一个手语')
  await page.getByTestId('profile-save').click()
  await page.waitForURL('/me')
  await expect(page.getByTestId('me-nickname')).toHaveText('林间小猫')
  await expect(page.getByTestId('me-bio')).toHaveText('每天学会一个手语')
  await expect(page.locator('.profile .avatar')).toHaveAttribute('data-avatar', 'black')
  // 页眉右上角的头像跟着变
  await expect(page.locator('.topbar .avatar')).toHaveAttribute('data-avatar', 'black')

  // 别人在公开主页上看到新的头像、昵称和签名
  const code = (await page.locator('.code').first().innerText()).trim()
  const guest = await (await browser.newContext()).newPage()
  await guest.goto(`/profile/${code}`)
  await expect(guest.locator('.profile-name')).toHaveText('林间小猫')
  await expect(guest.getByTestId('profile-bio-text')).toHaveText('每天学会一个手语')
  await expect(guest.locator('.profile .avatar')).toHaveAttribute('data-avatar', 'black')
  await guest.context().close()

  // 昵称不能空着；签名可以清空
  await page.goto('/me/edit')
  await page.getByTestId('profile-nickname').fill('   ')
  await page.getByTestId('profile-save').click()
  await expect(page.getByText('昵称不能空着')).toBeVisible()
  await page.getByTestId('profile-nickname').fill('林间小猫')
  await page.getByTestId('profile-bio').fill('')
  await page.getByTestId('profile-save').click()
  await page.waitForURL('/me')
  await expect(page.getByTestId('me-bio')).toHaveCount(0)
})
