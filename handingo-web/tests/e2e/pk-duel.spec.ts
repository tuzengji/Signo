import { test, expect, type Page } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

/** 等到对局页出现指定题号的题目。 */
async function onQuestion(page: Page, index: number) {
  await expect(page.getByTestId('duel-question').first()).toHaveAttribute('data-question-index', String(index), { timeout: 20_000 })
}

test('room race: A opens a room, B joins by code, both start together, the higher score wins', async ({ browser }) => {
  test.setTimeout(120_000)

  const ctxA = await browser.newContext()
  const ctxB = await browser.newContext()
  const a = await ctxA.newPage()
  const b = await ctxB.newPage()
  await signUp(a, freshPhone(), '甲')
  await signUp(b, freshPhone(), '乙')

  // 甲开房间，拿到 4 位房间号；一个人的时候不能开始
  await a.goto('/pk', { waitUntil: 'networkidle' })
  await a.getByTestId('pk-room-create').click()
  await a.waitForURL(/\/pk\/room\/\d{4}$/)
  const code = (await a.getByTestId('room-code').innerText()).trim()
  expect(code).toMatch(/^\d{4}$/)
  await expect(a.getByTestId('room-start')).toBeDisabled()

  // 乙凭房间号进来，不需要先加好友
  await b.goto('/pk', { waitUntil: 'networkidle' })
  await b.getByTestId('pk-room-code-input').fill(code)
  await b.getByTestId('pk-room-join').click()
  await b.waitForURL(new RegExp(`/pk/room/${code}$`))
  await expect(b.getByTestId('room-wait')).toBeVisible()
  await expect(a.getByTestId('room-guest')).toContainText('乙')

  // 没有主题可选：题目从整本词典里抽。房主改难度，对方同步看到
  await expect(a.locator('[data-testid^=room-theme-]')).toHaveCount(0)
  await expect(b.getByTestId('room-settings')).toHaveText('小树苗')
  await a.getByTestId('pk-difficulty-leaf').click()
  await expect(b.getByTestId('room-settings')).toHaveText('小树叶')
  await a.getByTestId('pk-difficulty-seedling').click()
  await expect(b.getByTestId('room-settings')).toHaveText('小树苗')

  // 开始：两边一起进对局，倒计时后同时看到第 1 题
  await expect(a.getByTestId('room-start')).toBeEnabled()
  await a.getByTestId('room-start').click()
  await a.waitForURL(/\/pk\/match\//, { timeout: 20_000 })
  await b.waitForURL(/\/pk\/match\//, { timeout: 20_000 })
  await Promise.all([onQuestion(a, 0), onQuestion(b, 0)])

  // 标准答案（只在非生产环境开放的接口）
  const matchId = a.url().split('/pk/match/')[1]
  const keyRes = await a.request.get(`/api/pk/match/${matchId}/answer-key`)
  expect(keyRes.ok()).toBeTruthy()
  const { answerKey } = (await keyRes.json()) as { answerKey: number[] }
  expect(answerKey.length).toBe(15)

  // 乙答错第 1 题：扣分，直接进下一题
  await b.getByTestId(`duel-choice-${(answerKey[0] + 1) % 4}`).click()
  await onQuestion(b, 1)
  await expect(b.getByTestId('duel-score-self')).toHaveText('-5')
  await expect(b.getByTestId('duel-gain')).toHaveText('-5')

  // 甲各做各的，不用等乙；答对加分，答得快还有速度分。乙那边实时看到甲的进度和分数
  await a.getByTestId(`duel-choice-${answerKey[0]}`).click()
  await onQuestion(a, 1)
  const first = Number(await a.getByTestId('duel-score-self').innerText())
  expect(first).toBeGreaterThanOrEqual(10)
  expect(first).toBeLessThanOrEqual(15)
  await expect(b.getByTestId('duel-score-opponent')).toHaveText(String(first))
  for (let i = 1; i < 15; i++) {
    await a.getByTestId(`duel-choice-${answerKey[i]}`).click()
    if (i < 14) await onQuestion(a, i + 1)
  }

  // 甲先答完：对局不结束，甲等乙；乙看到剩余时间，继续答
  await expect(a.getByTestId('duel-waiting')).toBeVisible()
  await expect(b.getByTestId('duel-grace')).toBeVisible()
  await expect(b.getByTestId('duel-score-opponent-progress')).toHaveAttribute('data-answered', '15')
  for (let i = 1; i < 15; i++) {
    await b.getByTestId(`duel-choice-${answerKey[i]}`).click()
    if (i < 14) await onQuestion(b, i + 1)
  }

  // 两人都答完，比总分：甲全对，乙错了一题
  await expect(a.getByTestId('duel-finished')).toContainText('获胜', { timeout: 10_000 })
  await expect(b.getByTestId('duel-finished')).toContainText('惜败', { timeout: 10_000 })

  // 回房间再来一局：对手回来之前不能开始
  await a.getByTestId('duel-again').click()
  await a.waitForURL(new RegExp(`/pk/room/${code}$`))
  await expect(a.getByTestId('room-start')).toBeDisabled()
  await b.getByTestId('duel-again').click()
  await b.waitForURL(new RegExp(`/pk/room/${code}$`))
  await expect(a.getByTestId('room-start')).toBeEnabled()

  // 房主离开，房间关闭
  await a.getByTestId('room-leave').click()
  await expect(b.getByTestId('room-gone')).toContainText('房主关了房间')

  await ctxA.close()
  await ctxB.close()
})
