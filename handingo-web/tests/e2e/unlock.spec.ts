import { test, expect, type Page } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

/** 把「开始」标着的那一关全部答对，停在结算页。 */
async function clearNextLesson(page: Page) {
  await page.locator('.node--next:visible').first().click()
  await page.waitForURL(/\/learn\//)
  const lessonId = page.url().split('/learn/')[1]
  const questions: { id: string }[] = await (await page.request.get(`/api/learn/lesson/${lessonId}`)).json()
  const answers: Record<string, number> = await (await page.request.get(`/api/test/lesson-answers?lessonId=${lessonId}`)).json()
  for (const question of questions) {
    await page.getByTestId(`choice-${answers[question.id]}`).click()
    await page.getByTestId('next-question').click()
  }
  await expect(page.getByTestId('lesson-complete')).toBeVisible({ timeout: 10_000 })
}

test('学习路线是一条线：通关上一个单元才开下一个', async ({ page }) => {
  test.setTimeout(120_000)
  await signUp(page, freshPhone(), '走直线')

  // 一开始只有第一个单元开着
  const main = page.locator('.home-main > .path')
  await expect(main.locator('details.unit')).toHaveCount(1)
  const lockedAtStart = await main.getByTestId('unit-locked').count()
  expect(lockedAtStart).toBeGreaterThan(0)

  // 锁着的单元，综合复习考验也进不去
  const secondId = (await main.locator('.unit--locked').first().getAttribute('id'))!.replace(/^unit-/, '')
  const pool = await page.request.post('/api/exam/pool', { data: { unitId: secondId } })
  expect(pool.status()).toBe(403)
  await page.goto(`/exam/${secondId}`)
  await expect(page.getByTestId('exam-locked')).toBeVisible()
  await page.goto('/')

  // 把第一个单元的关卡一关一关学完
  const total = Number((await main.locator('details.unit .unit-count').innerText()).split('/')[1])
  for (let i = 0; i < total; i++) {
    await clearNextLesson(page)
    if (i < total - 1) {
      await expect(page.getByText('新单元开了')).toHaveCount(0)
      await page.getByRole('button', { name: '继续' }).click()
      await page.waitForURL('/')
      await expect(main.getByTestId('unit-locked')).toHaveCount(lockedAtStart)
    }
  }

  // 最后一关的结算页告诉你新单元开了；回到首页，第二个单元开着并且默认展开
  await expect(page.getByText('新单元开了')).toBeVisible()
  await page.getByRole('button', { name: '继续' }).click()
  await page.waitForURL('/')
  await expect(main.getByTestId('unit-locked')).toHaveCount(lockedAtStart - 1)
  const second = main.locator(`#unit-${secondId}`)
  await expect(second).toHaveAttribute('open', '')
  await expect(second.locator('.node--next')).toBeVisible()
  expect((await page.request.post('/api/exam/pool', { data: { unitId: secondId } })).status()).toBe(200)
})
