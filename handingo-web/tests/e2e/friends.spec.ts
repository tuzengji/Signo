import { test, expect, type Browser } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

async function newPlayer(browser: Browser, nickname: string) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await signUp(page, freshPhone(), nickname)
  return { context, page }
}

test('好友：互加、本周排行、聊天、加油、邀请对战、比一比、删除', async ({ browser }) => {
  test.setTimeout(120_000)
  const a = await newPlayer(browser, '好友甲')
  const b = await newPlayer(browser, '好友乙')

  // 乙输入甲的好友码，两边就都是好友了
  // 好友不在导航里：点头像进个人页，再点「好友」
  await a.page.getByTestId('me-link').click()
  await a.page.getByTestId('me-friends-link').click()
  await a.page.waitForURL('/friends')
  await expect(a.page.getByTestId('friends-empty')).toBeVisible()
  const codeA = (await a.page.getByTestId('my-friend-code').innerText()).trim()
  await b.page.goto('/friends')
  const codeB = (await b.page.getByTestId('my-friend-code').innerText()).trim()
  await b.page.getByTestId('friend-code-input').fill(codeA)
  await b.page.getByTestId('friend-add').click()
  await expect(b.page.getByTestId('friend-row')).toContainText('好友甲')
  await a.page.reload()
  // 本周排行里是自己和这位好友两行
  await expect(a.page.getByTestId('friend-board').locator('li')).toHaveCount(2)

  // 甲发一句话：乙的好友页和右上角头像上出现未读数，点进去看到，未读数消失
  await a.page.getByTestId('friend-row').click()
  await a.page.waitForURL(`/friends/${codeB}`)
  await a.page.getByTestId('chat-input').fill('你好，一起学手语吧')
  await a.page.getByTestId('chat-send').click()
  await expect(a.page.getByTestId('chat-message')).toHaveCount(1)
  await b.page.reload()
  await expect(b.page.getByTestId('friend-unread')).toHaveText('1')
  await expect(b.page.getByTestId('me-unread')).toHaveText('1')
  await b.page.getByTestId('friend-row').click()
  await expect(b.page.getByTestId('chat-message')).toContainText('你好，一起学手语吧')

  // 乙回一句、点加油：甲不刷新，几秒内收到
  await b.page.getByTestId('chat-input').fill('好呀')
  await b.page.getByTestId('chat-input').press('Enter')
  await expect(a.page.getByTestId('chat-message')).toHaveCount(2, { timeout: 10_000 })
  await b.page.getByTestId('chat-cheer-button').click()
  await expect(a.page.getByTestId('chat-cheer')).toContainText('给你加油', { timeout: 10_000 })
  await b.page.goto('/friends')
  await expect(b.page.getByTestId('friend-unread')).toHaveCount(0)

  // 甲邀请对战：乙从聊天里的邀请进同一个房间
  await a.page.getByTestId('chat-invite-button').click()
  await a.page.waitForURL(/\/pk\/room\/\d{4}$/)
  const room = a.page.url().split('/').pop()!
  await b.page.goto(`/friends/${codeA}`)
  await b.page.getByTestId('chat-invite').getByRole('link', { name: '加入' }).click()
  await b.page.waitForURL(`/pk/room/${room}`)
  await expect(a.page.getByText('好友乙').first()).toBeVisible({ timeout: 10_000 })

  // 公开主页上有「和你比一比」；排行榜可以只看好友
  await b.page.goto(`/profile/${codeA}`)
  await expect(b.page.getByTestId('friend-compare')).toBeVisible()
  await b.page.goto('/leaderboard?scope=friends')
  await expect(b.page.locator('.ranks .rank')).toHaveCount(2)

  // 乙删除好友：甲再发就发不出去，聊天页回到好友页
  await b.page.goto(`/profile/${codeA}`)
  await b.page.getByTestId('friend-remove').click()
  await b.page.getByTestId('friend-remove-confirm').click()
  await b.page.waitForURL('/friends')
  await expect(b.page.getByTestId('friends-empty')).toBeVisible()
  const refused = await a.page.request.post(`/api/friends/${codeB}/messages`, { data: { kind: 'text', body: '还在吗' } })
  expect(refused.status()).toBe(403)
  await a.page.goto(`/friends/${codeB}`)
  await a.page.waitForURL('/friends')

  await a.context.close()
  await b.context.close()
})
