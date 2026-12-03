"""错题本和下拉菜单验收：答题时把题目加入错题本，在错题本里查看、再练、移出；词典的下拉菜单是页面自己画的。
用法：python3 mistakes.py <dev|qa> <截图目录>，两种方式的含义同 race.py。
"""
import asyncio, random, secrets, sys, time
from playwright.async_api import async_playwright, expect
MODE, OUT = sys.argv[1], sys.argv[2]
B = "http://localhost:3000" if MODE == "dev" else "https://localhost:3443/Handingo"
issues = []; log = lambda *a: print(*a, flush=True)
toggle = lambda pg: pg.get_by_test_id("mistake-toggle")
overflow = "document.documentElement.scrollWidth - document.documentElement.clientWidth"

async def answer(pg, known):
    """选一个选项（答错过的照着正确答案选），返回是否答对。"""
    await pg.locator("[data-testid^=choice-]:not([disabled])").first.wait_for(timeout=10000)
    key = await pg.evaluate("() => [...document.querySelectorAll('.quiz-body img, .quiz-body video')].map(e => e.getAttribute('src')).join('|') + '#' + document.querySelector('.quiz-prompt h2').innerText")
    labels = await pg.locator(".choice-text").all_inner_texts()
    await pg.get_by_test_id(f"choice-{known.get(key, 0)}").click()
    sheet = pg.get_by_test_id("answer-feedback"); await sheet.wait_for(timeout=10000)
    good = "is-good" in (await sheet.get_attribute("class"))
    if not good:
        right = (await sheet.locator(".verdict-note").inner_text()).split("正确答案：")[1].strip()
        known[key] = labels.index(right) if right in labels else "ABCD".index(right)
    return good

async def next_question(pg):
    await pg.get_by_test_id("next-question").click()
    await pg.wait_for_function("() => !document.querySelector('[data-testid=answer-feedback]') || document.querySelector('[data-testid=lesson-complete]')", timeout=15000)

async def run(br, width, height):
    ctx = await br.new_context(ignore_https_errors=True, viewport={"width": width, "height": height}); pg = await ctx.new_page()
    pg.on("pageerror", lambda e: issues.append(f"[{width}] pageerror: {str(e)[:200]}"))
    pg.on("console", lambda m: issues.append(f"[{width}] console: {m.text[:200]}") if m.type == "error" else None)
    pg.on("response", lambda r: issues.append(f"[{width}] {r.status} {r.request.method} {r.url[len(B):][:90]}") if r.status >= 400 else None)
    if MODE == "dev":
        phone = "139" + str(int(time.time() * 1000) % 10**7).zfill(7) + str(random.randint(0, 9))
        assert (await pg.request.post(B + "/auth/api/test-login", data={"phone": phone})).ok
    else:
        await ctx.add_cookies([{"name": "__Host-shouyulove_account", "value": f"qa-handingo-duel-m-{secrets.token_hex(12)}", "url": "https://localhost:3443/", "secure": True, "httpOnly": True, "sameSite": "Lax"}])
    await pg.goto(B + "/login", wait_until="networkidle")
    await pg.get_by_test_id("nickname-input").fill("验收错题"); await pg.get_by_test_id("register-submit").click(); await pg.wait_for_url(B + "/")

    await pg.goto(B + "/mistakes", wait_until="networkidle"); await expect(pg.get_by_test_id("mistakes-empty")).to_be_visible(); await pg.screenshot(path=f"{OUT}/book-empty-{width}.png")
    await pg.goto(B + "/wordbook", wait_until="networkidle"); assert pg.url == B + "/mistakes", pg.url
    assert await pg.locator("[data-testid^=chapter-review-]").count() == 0
    log(f"[{width}] 1 错题本一开始是空的；旧地址 /wordbook 跳到 /mistakes ok")

    await pg.goto(B + "/", wait_until="networkidle"); await pg.get_by_test_id("lesson-link").first.click(); await pg.wait_for_url("**/learn/**")
    known = {}
    # 第一题：还没答就先加入，出结果后按钮仍是「已加入」
    await pg.get_by_test_id("choice-0").wait_for(); await expect(toggle(pg)).to_have_attribute("aria-pressed", "false")
    await toggle(pg).click(); await expect(toggle(pg)).to_have_attribute("aria-pressed", "true"); await pg.wait_for_timeout(300); await pg.screenshot(path=f"{OUT}/question-{width}.png")
    await answer(pg, known); await expect(toggle(pg)).to_have_attribute("aria-pressed", "true"); await expect(toggle(pg)).to_have_text("已加入")
    await next_question(pg)
    # 第二题：出结果后在结果条里加入
    await answer(pg, known); await expect(toggle(pg)).to_have_text("加入错题本"); await toggle(pg).click(); await expect(toggle(pg)).to_have_attribute("aria-pressed", "true")
    await pg.wait_for_timeout(400); await pg.screenshot(path=f"{OUT}/result-{width}.png"); assert await pg.evaluate(overflow) <= 1
    await next_question(pg)
    # 第三题：加入后再点一下就移出
    await answer(pg, known); await toggle(pg).click(); await expect(toggle(pg)).to_have_attribute("aria-pressed", "true"); await toggle(pg).click(); await expect(toggle(pg)).to_have_attribute("aria-pressed", "false")
    await next_question(pg)
    await pg.get_by_test_id("quiz-close").click()
    try: await pg.get_by_test_id("quiz-leave-confirm").click(timeout=1500)
    except Exception: pass
    await pg.wait_for_url(B + "/")
    log(f"[{width}] 2 答题前、出结果后都能加入错题本；再点一下移出 ok")

    row = pg.locator("[data-testid^=chapter-review-]:visible"); await expect(row).to_have_count(1); await expect(row).to_contain_text("2")
    await pg.goto(B + "/mistakes", wait_until="networkidle"); await expect(pg.get_by_test_id("mistake-item")).to_have_count(2); await expect(pg.get_by_test_id("mistakes-count")).to_contain_text("2")
    await pg.screenshot(path=f"{OUT}/book-{width}.png"); assert await pg.evaluate(overflow) <= 1
    log(f"[{width}] 3 错题本里有这 2 题，首页那个单元下面出现「练错题本 2 题」 ok")

    # 再练一次：只有这一题，按钮显示已加入；答对后结算，回到错题本
    await pg.get_by_test_id("mistake-retry").first.click(); await pg.wait_for_url("**/review?questionId=**")
    await pg.get_by_test_id("choice-0").wait_for(); await expect(toggle(pg)).to_have_attribute("aria-pressed", "true"); await expect(pg.locator(".quiz-count")).to_have_text("1/1")
    for _ in range(4):
        await answer(pg, known); await next_question(pg)
        if await pg.get_by_test_id("lesson-complete").count(): break
    await pg.get_by_test_id("lesson-complete").wait_for(timeout=15000); await pg.get_by_role("button", name="回到错题本").click(); await pg.wait_for_url(B + "/mistakes")
    await expect(pg.get_by_test_id("mistake-item")).to_have_count(2)
    await pg.get_by_test_id("mistakes-practice").click(); await pg.wait_for_url("**/review?mode=book"); await pg.get_by_test_id("choice-0").wait_for(); await expect(pg.locator(".quiz-count")).to_have_text("1/2")
    log(f"[{width}] 4 「再练一次」只出这一题，答对后正常结算并回到错题本；「练一组」出 2 题 ok")

    await pg.goto(B + "/mistakes", wait_until="networkidle")
    await pg.get_by_test_id("mistake-remove").first.click(); await expect(pg.get_by_test_id("mistake-item")).to_have_count(1)
    await pg.get_by_test_id("mistake-remove").first.click(); await expect(pg.get_by_test_id("mistakes-empty")).to_be_visible()
    await pg.goto(B + "/review?mode=book", wait_until="domcontentloaded"); await expect(pg.get_by_text("错题本里没有可练的题")).to_be_visible()
    log(f"[{width}] 5 逐条移出后错题本变空，此时去练会提示没有可练的题 ok")

    # 导航里的「词典」一栏：词典和错题本两页来回切换
    await pg.goto(B + "/dictionary", wait_until="networkidle"); await expect(pg.get_by_test_id("switch-dictionary")).to_have_attribute("aria-current", "page")
    await pg.get_by_test_id("switch-mistakes").click(); await pg.wait_for_url(B + "/mistakes"); await expect(pg.get_by_test_id("switch-mistakes")).to_have_attribute("aria-current", "page")
    await pg.get_by_test_id("switch-dictionary").click(); await pg.wait_for_url(B + "/dictionary")
    tab = pg.locator("nav a[aria-current=page]:visible", has_text="词典").first; await expect(tab).to_be_visible()
    # 词典的两个下拉菜单：页面上没有系统原生的 select
    await pg.goto(B + "/dictionary", wait_until="networkidle"); assert await pg.locator("select").count() == 0
    topic = pg.get_by_test_id("dictionary-topic"); await topic.click(); await expect(pg.get_by_role("listbox")).to_be_visible(); await pg.wait_for_timeout(300); await pg.screenshot(path=f"{OUT}/select-{width}.png")
    assert await pg.evaluate(overflow) <= 1
    # 选完就生效，不用再点查找
    await pg.get_by_role("option").nth(1).click(); await pg.wait_for_url("**/dictionary?**topic=**"); await pg.wait_for_load_state("networkidle")
    topic = pg.get_by_test_id("dictionary-topic"); await expect(pg.get_by_role("listbox")).to_have_count(0); picked = (await topic.inner_text()).strip(); assert picked and picked != "全部主题"
    module = pg.get_by_test_id("dictionary-module"); await module.focus(); await pg.keyboard.press("ArrowDown"); await pg.keyboard.press("Escape"); await expect(pg.get_by_role("listbox")).to_have_count(0)
    await topic.click(); await pg.get_by_test_id("dictionary-count").click(); await expect(pg.get_by_role("listbox")).to_have_count(0)
    await pg.get_by_role("button", name="查找").click(); await pg.wait_for_url("**/dictionary?**topic=**"); await pg.wait_for_load_state("networkidle")
    assert "topic=&" not in pg.url + "&" and (await pg.get_by_test_id("dictionary-topic").inner_text()).strip() == picked
    count = await pg.get_by_test_id("dictionary-entry").count(); assert count > 0
    # 键盘：下移两项，回车选中
    await module.focus(); await pg.keyboard.press("Enter"); await pg.keyboard.press("ArrowDown"); await pg.keyboard.press("Enter")
    await pg.wait_for_url("**/dictionary?**module=%**"); await pg.wait_for_load_state("networkidle"); assert (await pg.get_by_test_id("dictionary-module").inner_text()).strip() != "全部来源"
    log(f"[{width}] 6 词典的下拉菜单是页面自己画的：鼠标、键盘、点别处收起都正常，选「{picked}」后查到 {count} 个词 ok")
    await ctx.close()

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for width, height in [(390, 844), (1280, 900)]: await run(br, width, height)
        await br.close()
    log("ISSUES", len(issues)); [log("  ", i) for i in issues[:20]]
asyncio.run(main())
