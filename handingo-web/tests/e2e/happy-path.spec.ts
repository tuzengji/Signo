import { test, expect } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

test('sign up -> home -> play first lesson -> see XP', async ({ page }) => {
  await signUp(page, freshPhone(), '试林友')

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

  for (const q of questions) {
    const correct = answers[q.id]
    await expect(page.getByTestId(`choice-${correct}`)).toBeVisible({ timeout: 5000 })
    await page.getByTestId(`choice-${correct}`).click()
    await expect(page.getByTestId('answer-feedback')).toBeVisible({ timeout: 5000 })
    await page.getByTestId('next-question').click()
  }

  await expect(page.getByTestId('lesson-complete')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByTestId('xp-gain')).toContainText(/\+\d+ XP/)
})
