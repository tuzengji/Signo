import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

async function getFriendCode(page: Page): Promise<string> {
  await page.goto('/me')
  const code = (await page.locator('.code').first().innerText()).trim()
  if (!/^[A-Z0-9]{6}$/.test(code)) throw new Error(`unexpected friend code on /me: ${code}`)
  return code
}

/** 好友对战收在知识竞赛页的折叠块里。等页面稳定后再展开，开发服务首次编译时会整页重载一次。 */
async function openDuelPanel(page: Page) {
  await page.goto('/pk', { waitUntil: 'networkidle' })
  const fold = page.locator('details', { hasText: '好友对战' })
  await fold.locator('summary').click()
  await expect(fold).toHaveAttribute('open', '')
}

test('topic PK happy path: A invites B, both play 15 casual questions', async ({ browser }) => {
  test.setTimeout(120_000)

  const ctxA: BrowserContext = await browser.newContext()
  const ctxB: BrowserContext = await browser.newContext()
  const a = await ctxA.newPage()
  const b = await ctxB.newPage()

  await signUp(a, freshPhone(), '甲')
  await signUp(b, freshPhone(), '乙')

  const codeB = await getFriendCode(b)

  // A adds B as friend.
  await a.goto('/friends')
  await a.getByPlaceholder(/好友码/).fill(codeB)
  await a.getByRole('button', { name: '加好友' }).click()
  await expect(a.getByText('乙').first()).toBeVisible({ timeout: 5000 })

  // A goes to /pk and sends a 常用语 + casual invite.
  await openDuelPanel(a)
  await a.getByTestId('pk-theme-常用语').click()
  await a.getByTestId('pk-mode-casual').click()
  await a.getByTestId('pk-friend-select').selectOption({ index: 0 })
  await a.getByTestId('pk-send-invite').click()

  // B sees inbox, accepts.
  await openDuelPanel(b)
  const accept = b.getByTestId('invite-accept').first()
  await expect(accept).toBeVisible({ timeout: 8000 })
  await accept.click()

  // Both lands on /pk/match/{id}; await countdown disappears.
  await b.waitForURL(/\/pk\/match\//, { timeout: 20_000 })
  await a.waitForURL(/\/pk\/match\//, { timeout: 20_000 })

  await expect(a.getByTestId('duel-question').first()).toBeVisible({ timeout: 20_000 })
  await expect(b.getByTestId('duel-question').first()).toBeVisible({ timeout: 20_000 })

  // Pull answer key for both (test-only route).
  const matchId = a.url().split('/pk/match/')[1]
  const keyRes = await a.request.get(`/api/pk/match/${matchId}/answer-key`)
  expect(keyRes.ok()).toBeTruthy()
  const { answerKey } = (await keyRes.json()) as { answerKey: number[] }
  expect(answerKey.length).toBe(15)

  // Both answer all 15 correctly. Round only advances when both have answered.
  for (let i = 0; i < 15; i++) {
    await Promise.all([
      a.getByTestId(`duel-choice-${answerKey[i]}`).click(),
      b.getByTestId(`duel-choice-${answerKey[i]}`).click(),
    ])
    if (i < 14) {
      // Wait for the next question to render — testid stays the same but image src changes.
      // Cheap synchro: poll deadline / the choice buttons re-enable.
      await a.waitForTimeout(400)
      await b.waitForTimeout(400)
    }
  }

  await expect(a.getByTestId('duel-finished')).toBeVisible({ timeout: 10_000 })
  await expect(b.getByTestId('duel-finished')).toBeVisible({ timeout: 10_000 })

  await ctxA.close()
  await ctxB.close()
})
