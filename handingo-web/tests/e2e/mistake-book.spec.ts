import { test, expect } from '@playwright/test'
import { freshPhone, signUp } from './support/signIn'

test('答题时加入错题本 -> 在错题本里查看、再练、移出', async ({ page }) => {
  await signUp(page, freshPhone(), '记错题')

  await page.goto('/mistakes')
  await expect(page.getByTestId('mistakes-empty')).toBeVisible()
  // 旧地址（原来叫词语本）跳到错题本
  await page.goto('/wordbook')
  await expect(page).toHaveURL(/\/mistakes$/)

  await page.goto('/')
  await page.getByTestId('lesson-link').first().click()
  await page.waitForURL(/\/learn\//)
  const lessonId = page.url().split('/learn/')[1]
  const questions: { id: string; choices: string[] }[] = await (await page.request.get(`/api/learn/lesson/${lessonId}`)).json()
  const answers: Record<string, number> = await (await page.request.get(`/api/test/lesson-answers?lessonId=${lessonId}`)).json()
  const toggle = page.getByTestId('mistake-toggle')

  // 第一题：答错，在结果条里点「加入错题本」
  const first = questions[0]
  await page.getByTestId(`choice-${(answers[first.id] + 1) % first.choices.length}`).click()
  await expect(page.getByTestId('answer-feedback')).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.getByTestId('next-question').click()

  // 第二题：还没答就加入，再点一下移出
  await expect(page.getByTestId('answer-feedback')).toHaveCount(0)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')

  // 错题本里只有第一题；系统不会把答错的题自动放进来
  await page.goto('/mistakes')
  await expect(page.getByTestId('mistake-item')).toHaveCount(1)
  await expect(page.getByTestId('mistakes-count')).toContainText('1')

  // 首页那个单元下面出现练错题本的入口
  await page.goto('/')
  await expect(page.locator('[data-testid^=chapter-review-]:visible')).toHaveCount(1)

  // 再练一次：只出这一题，按钮显示已加入
  await page.goto('/mistakes')
  await page.getByTestId('mistake-retry').click()
  await page.waitForURL(/\/review\?questionId=/)
  await expect(page.getByTestId(`choice-${answers[first.id]}`)).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.getByTestId(`choice-${answers[first.id]}`).click()
  await page.getByTestId('next-question').click()
  await expect(page.getByTestId('lesson-complete')).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: '回到错题本' }).click()
  await page.waitForURL(/\/mistakes$/)

  // 移出后变空
  await page.getByTestId('mistake-remove').click()
  await expect(page.getByTestId('mistakes-empty')).toBeVisible()
})

test('导航里的「词典」一栏：词典和错题本两页可以来回切换', async ({ page }) => {
  await signUp(page, freshPhone(), '翻词典')
  await page.getByRole('link', { name: '词典', exact: true }).first().click()
  await page.waitForURL(/\/dictionary$/)
  await expect(page.getByTestId('switch-dictionary')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByTestId('dictionary-entry').first()).toBeVisible()
  await page.getByTestId('switch-mistakes').click()
  await page.waitForURL(/\/mistakes$/)
  await expect(page.getByTestId('switch-mistakes')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByTestId('mistakes-empty')).toBeVisible()
  await page.getByTestId('switch-dictionary').click()
  await page.waitForURL(/\/dictionary$/)
})

test('词典的下拉菜单是页面自己画的，不用系统原生的 select', async ({ page }) => {
  await page.goto('/dictionary')
  await expect(page.locator('select')).toHaveCount(0)

  const topic = page.getByTestId('dictionary-topic')
  await topic.click()
  await expect(page.getByRole('listbox')).toBeVisible()
  // 选完就生效，不用再点查找
  await page.getByRole('option').nth(1).click()
  await page.waitForURL(/\/dictionary\?.*topic=[^&]+/)
  await expect(page.getByRole('listbox')).toHaveCount(0)
  const picked = (await page.getByTestId('dictionary-topic').innerText()).trim()
  expect(picked).not.toBe('全部主题')

  // 键盘：回车打开，下移一项，回车选中；Esc 收起
  const source = page.getByTestId('dictionary-module')
  await source.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(source).toHaveText('全部来源')

  // 查词语时筛选还留着
  await page.getByRole('textbox', { name: '查找词语或同义词' }).fill('画')
  await page.getByRole('button', { name: '查找' }).click()
  await page.waitForURL(/\/dictionary\?.*q=%E7%94%BB.*topic=[^&]+/)
  await expect(page.getByTestId('dictionary-topic')).toHaveText(picked)
  await expect(page.getByTestId('dictionary-entry').first()).toBeVisible()
})
