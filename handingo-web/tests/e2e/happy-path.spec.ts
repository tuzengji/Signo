import { test, expect } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

test('sign up -> home -> play first lesson -> see XP', async ({ page }) => {
  await signUp(page, freshPhone(), '新同学')

  await expect(page.getByTestId('lesson-link').first()).toBeVisible()

  await page.getByTestId('lesson-link').first().click()
  await page.waitForURL(/\/learn\//)
  const lessonId = page.url().split('/learn/')[1]
  expect(lessonId).toBeTruthy()

  // The lesson API needs the signed-in session, so go through the page's own request context.
  // Fetch questions + answer key via the non-production test route so the run is
  // deterministic regardless of shuffled answerIndex in seed data.
  const questionsRes = await page.request.get(`/api/learn/lesson/${lessonId}`)
  expect(questionsRes.ok()).toBeTruthy()
  const questions: { id: string }[] = await questionsRes.json()

  const answersRes = await page.request.get(`/api/test/lesson-answers?lessonId=${lessonId}`)
  expect(answersRes.ok()).toBeTruthy()
  const answers: Record<string, number> = await answersRes.json()

  for (const [i, q] of questions.entries()) {
    const correct = answers[q.id]
    await expect(page.getByTestId(`choice-${correct}`)).toBeVisible({ timeout: 5000 })
    await page.getByTestId(`choice-${correct}`).click()
    await expect(page.getByTestId('answer-feedback')).toBeVisible({ timeout: 5000 })
    // 连着答对：从第 2 题起，结果条和进度条旁边都亮出连对数
    // 答过题之后点叉：先问一句，选「接着答」留在原地
    if (i === 0) {
      await page.getByTestId('next-question').click()
      await page.getByTestId('quiz-close').click()
      await expect(page.getByTestId('quiz-leave')).toBeVisible()
      await page.getByTestId('quiz-stay').click()
      await expect(page.getByTestId('quiz-leave')).toHaveCount(0)
      await expect(page).toHaveURL(/\/learn\//)
      continue
    }
    if (i >= 1) {
      await expect(page.getByTestId('verdict-combo')).toContainText(String(i + 1))
      await expect(page.getByTestId('combo')).toContainText(String(i + 1))
    }
    await page.getByTestId('next-question').click()
  }

  await expect(page.getByTestId('lesson-complete')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByTestId('xp-gain')).toContainText(/\+\d+ XP/)
  await expect(page.getByTestId('best-combo')).toContainText(String(questions.length))
  await expect(page.getByTestId('level-progress')).toBeVisible()

  // 回到首页：顶栏的连胜变成 1 天，这一周里今天那一格亮了，第一关变成已通过，「开始」移到下一关
  await page.getByRole('button', { name: '继续' }).click()
  await page.waitForURL('/')
  await expect(page.getByTestId('hud')).toContainText('1')
  await expect(page.locator('.week li.is-today')).toHaveClass(/is-lit/)
  await expect(page.locator('.node--cleared')).toHaveCount(1)

  // 一开始开着前 5 个单元；后面的锁着，里面的关卡不画出来。还没通关过单元，所以没有开放名额
  const main = page.locator('.home-main > .path')
  await expect(main.locator('details.unit')).toHaveCount(5)
  const locked = main.getByTestId('unit-locked').first()
  await expect(locked).toBeVisible()
  await expect(main.locator('.unit--locked .node')).toHaveCount(0)
  await locked.click()
  await expect(page.getByTestId('unit-sheet').first()).toBeVisible()
  await expect(page.getByTestId('unit-open')).toHaveCount(0)
  await expect(page.getByTestId('unit-exam').first()).toBeVisible()
  await page.getByTestId('unit-sheet-close').first().click()
  await expect(main.locator('details.unit')).toHaveCount(5)

  // 导航三项（主线、知识竞赛、词典），没有「个人」和「好友」：点右上角自己的头像进个人页，这时头像亮着
  await expect(page.locator('.topnav a')).toHaveCount(3)
  await expect(page.locator('.tabbar .tab')).toHaveCount(3)
  await expect(page.locator('.topnav a, .tabbar .tab').filter({ hasText: /个人|好友/ })).toHaveCount(0)
  await page.getByTestId('me-link').click()
  await page.waitForURL('/me')
  await expect(page.getByTestId('me-link')).toHaveAttribute('aria-current', 'page')
})
