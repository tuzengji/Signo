import { test, expect, type Page } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

/** 把这个单元里「开始」标着的那一关全部答对，停在结算页。 */
async function clearNextLesson(page: Page, unitId: string) {
  await page.locator(`#unit-${unitId} .node--next`).click()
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

test('学习路线：开着前 5 个单元，通关一个就能自己挑一个锁着的打开；综合复习不上锁', async ({ page }) => {
  test.setTimeout(150_000)
  await signUp(page, freshPhone(), '挑单元')

  const main = page.locator('.home-main > .path')
  await expect(main.locator('details.unit')).toHaveCount(5)
  const lockedAtStart = await main.getByTestId('unit-locked').count()
  expect(lockedAtStart).toBeGreaterThan(1)
  const firstId = (await main.locator('details.unit').first().getAttribute('id'))!.replace(/^unit-/, '')
  // 挑最后一个锁着的单元（不是紧挨着的下一个）
  const targetId = (await main.locator('.unit--locked').last().getAttribute('id'))!.replace(/^unit-/, '')

  // 综合复习不上锁：锁着的单元也能直接去考。但里面的关卡进不去，没有名额也开放不了
  expect((await page.request.post('/api/exam/pool', { data: { unitId: targetId } })).status()).toBe(200)
  expect((await page.request.post('/api/learn/unlock-unit', { data: { unitId: targetId } })).status()).toBe(409)
  await main.locator(`#unit-${targetId} [data-testid=unit-locked]`).click()
  await expect(page.locator(`#unit-${targetId} [data-testid=unit-open]`)).toHaveCount(0)
  await page.locator(`#unit-${targetId} [data-testid=unit-exam]`).click()
  await page.waitForURL(`/exam/${targetId}`)
  await page.goto('/')

  // 开着的单元互不牵连：第二个单元的第一关现在就能进
  await main.locator('details.unit').nth(1).locator('summary').click()
  await expect(main.locator('details.unit').nth(1).locator('.node--next')).toBeVisible()

  // 把第一个单元一关一关学完
  const total = Number((await main.locator(`#unit-${firstId} .unit-count`).innerText()).split('/')[1])
  for (let i = 0; i < total; i++) {
    await clearNextLesson(page, firstId)
    if (i < total - 1) {
      await expect(page.getByText('可以再开放一个新单元')).toHaveCount(0)
      await page.getByRole('button', { name: '继续' }).click()
      await page.waitForURL('/')
    }
  }
  await expect(page.getByText('可以再开放一个新单元')).toBeVisible()
  await page.getByRole('button', { name: '继续' }).click()
  await page.waitForURL('/')

  // 有名额了：锁着的单元标着「可开放」。挑那个最后的单元打开，它展开，名额用掉
  await expect(main.locator('.unit--locked.can-open')).toHaveCount(lockedAtStart)
  await main.locator(`#unit-${targetId} [data-testid=unit-locked]`).click()
  await page.locator(`#unit-${targetId} [data-testid=unit-open]`).click()
  await expect(main.locator(`details#unit-${targetId}`)).toHaveAttribute('open', '', { timeout: 10_000 })
  await expect(main.locator(`#unit-${targetId} .node--next`)).toBeVisible()
  await expect(main.getByTestId('unit-locked')).toHaveCount(lockedAtStart - 1)
  await expect(main.locator('.unit--locked.can-open')).toHaveCount(0)
  expect((await page.request.post('/api/learn/unlock-unit', { data: { unitId: targetId } })).status()).toBe(409)
})
