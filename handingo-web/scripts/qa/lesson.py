"""闯关验收：新用户打通第一关，检查答题反馈、结算和首页的变化。
用法：python3 lesson.py <dev|qa> <截图目录>，两种方式的含义同 race.py。
正式构建没有标准答案接口，这里每题先选第一个；答错时结果条会写出正确答案，等这道题再出现时照着选。
"""
import asyncio, random, secrets, sys, time
from playwright.async_api import async_playwright, expect
MODE, OUT = sys.argv[1], sys.argv[2]
B = "http://localhost:3000" if MODE == "dev" else "https://localhost:3443/Handingo"
issues = []; log = lambda *a: print(*a, flush=True)

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(ignore_https_errors=True, viewport={"width": 390, "height": 844}); pg = await ctx.new_page()
        pg.on("pageerror", lambda e: issues.append(f"pageerror: {str(e)[:200]}"))
        pg.on("console", lambda m: issues.append(f"console: {m.text[:200]}") if m.type == "error" else None)
        pg.on("response", lambda r: issues.append(f"{r.status} {r.request.method} {r.url[len(B):][:90]}") if r.status >= 400 else None)
        if MODE == "dev":
            phone = "139" + str(int(time.time() * 1000) % 10**7).zfill(7) + str(random.randint(0, 9))
            assert (await pg.request.post(B + "/auth/api/test-login", data={"phone": phone})).ok
        else:
            await ctx.add_cookies([{"name": "__Host-shouyulove_account", "value": f"qa-handingo-duel-l-{secrets.token_hex(12)}", "url": "https://localhost:3443/", "secure": True, "httpOnly": True, "sameSite": "Lax"}])
        await pg.goto(B + "/login", wait_until="networkidle")
        await pg.get_by_test_id("nickname-input").fill("验收闯关"); await pg.get_by_test_id("register-submit").click(); await pg.wait_for_url(B + "/")
        await expect(pg.get_by_test_id("hud")).to_be_visible(); await expect(pg.locator(".node--next .node-next:visible")).to_have_text("开始")
        await pg.wait_for_timeout(800); await pg.screenshot(path=f"{OUT}/home-before.png")
        first = await pg.locator(".node--next:visible").first.bounding_box(); assert first and first["y"] < 844, "the next lesson is not on the first screen"
        fonts = await pg.evaluate("document.fonts.ready.then(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family))")
        assert any("HandingoHei" in f for f in fonts) and any("HandingoLatin" in f for f in fonts), fonts
        log("1 首页：顶栏有连胜和落叶，「开始」在第一屏，标题字体和数字字体都加载了 ok")

        await pg.get_by_test_id("lesson-link").first.click(); await pg.wait_for_url("**/learn/**")
        rights = wrongs = best = run = 0; shot_right = shot_wrong = False
        known = {}
        for _ in range(120):
            if await pg.get_by_test_id("lesson-complete").count(): break
            # 认出这是哪道题；答错过的题，结果条上写着正确答案，下次照着选
            try: await pg.locator("[data-testid^=choice-]:not([disabled])").first.wait_for(timeout=8000)
            except Exception:
                if await pg.get_by_test_id("lesson-complete").count(): break
                raise
            key = await pg.evaluate("() => [...document.querySelectorAll('.quiz-body img, .quiz-body video')].map(e => e.getAttribute('src')).join('|') + '#' + document.querySelector('.quiz-prompt h2').innerText")
            labels = await pg.locator(".choice-text").all_inner_texts()
            choice = pg.get_by_test_id(f"choice-{known.get(key, 0)}")
            try: await choice.click(timeout=8000)
            except Exception:
                if await pg.get_by_test_id("lesson-complete").count(): break
                raise
            sheet = pg.get_by_test_id("answer-feedback"); await sheet.wait_for(timeout=8000)
            good = "is-good" in (await sheet.get_attribute("class"))
            if good:
                rights += 1; run += 1; best = max(best, run)
                if run >= 2: await expect(pg.get_by_test_id("verdict-combo")).to_contain_text(str(run))
                if not shot_right and run >= 2: await pg.wait_for_timeout(500); await pg.screenshot(path=f"{OUT}/right.png"); shot_right = True
            else:
                wrongs += 1; run = 0
                await expect(sheet).to_contain_text("正确答案"); assert await pg.get_by_test_id("verdict-combo").count() == 0
                answer = (await sheet.locator(".verdict-note").inner_text()).split("正确答案：")[1].strip()
                known[key] = labels.index(answer) if answer in labels else "ABCD".index(answer)
                if not shot_wrong: await pg.wait_for_timeout(500); await pg.screenshot(path=f"{OUT}/wrong.png"); shot_wrong = True
            await pg.get_by_test_id("next-question").click()
            await pg.wait_for_function("() => !document.querySelector('[data-testid=answer-feedback]') || document.querySelector('[data-testid=lesson-complete]')", timeout=15000)
        await pg.get_by_test_id("lesson-complete").wait_for(timeout=15000)
        log(f"2 答题：答对 {rights} 次、答错 {wrongs} 次，结果条的颜色、正确答案和连对数都对，最长连对 {best} ok")

        await expect(pg.get_by_test_id("xp-gain")).to_contain_text("XP"); await expect(pg.get_by_test_id("level-progress")).to_be_visible()
        await pg.wait_for_timeout(2600); await pg.screenshot(path=f"{OUT}/finish.png", full_page=True)
        xp = (await pg.get_by_test_id("xp-gain").inner_text()).replace("\n", " ")
        await pg.get_by_role("button", name="继续").click(); await pg.wait_for_url(B + "/")
        await expect(pg.get_by_test_id("hud")).to_contain_text("1"); await expect(pg.locator(".week li.is-today")).to_have_class("is-lit is-today")
        await expect(pg.locator(".node--cleared")).to_have_count(1); await expect(pg.locator(".node--next .node-next:visible")).to_have_count(1)
        await pg.wait_for_timeout(800); await pg.screenshot(path=f"{OUT}/home-after.png", full_page=True)
        log(f"3 结算（{xp}）和等级条都在；回到首页后连胜 1 天、今天那一格亮了、第一关变金色、「开始」移到第二关 ok")

        # 学习路线：开着前 5 个单元，其余锁着。锁着的单元点开是一张小卡片：没有名额时不能开放，但可以直接去考综合复习
        main = pg.locator(".home-main > .path"); await expect(main.locator("details.unit")).to_have_count(5)
        locked = await main.get_by_test_id("unit-locked").count(); assert locked > 0
        last = (await main.locator(".unit--locked").last.get_attribute("id")).replace("unit-", "", 1)
        assert (await pg.request.post(B + "/api/learn/unlock-unit", data={"unitId": last})).status == 409
        assert (await pg.request.post(B + "/api/exam/pool", data={"unitId": last})).status == 200
        await main.locator(f"#unit-{last} [data-testid=unit-locked]").click(); await expect(pg.locator(f"#unit-{last} [data-testid=unit-sheet]")).to_be_visible()
        assert await pg.locator(f"#unit-{last} [data-testid=unit-open]").count() == 0
        await pg.wait_for_timeout(400); await pg.screenshot(path=f"{OUT}/unit-sheet.png")
        await pg.locator(f"#unit-{last} [data-testid=unit-exam]").click(); await pg.wait_for_url(B + "/exam/" + last); await pg.goto(B + "/", wait_until="networkidle")
        log(f"3b 开着前 5 个单元，后面 {locked} 个锁着；没通关过单元时不能开放，但锁着的单元可以直接去考综合复习 ok")

        for path in ["/me", "/pk", "/leaderboard", "/leaderboard?scope=friends", "/mistakes", "/dictionary", "/badges", "/friends", "/teams"]:
            await pg.goto(B + path, wait_until="networkidle")
            over = await pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"); assert over <= 1, (path, over)
        # 导航三项，没有「个人」和「好友」：点右上角自己的头像进个人页
        await pg.goto(B + "/", wait_until="networkidle"); await expect(pg.locator(".tabbar .tab")).to_have_count(3); assert await pg.locator(".tabbar .tab", has_text="个人").count() == 0
        await pg.get_by_test_id("me-link").click(); await pg.wait_for_url(B + "/me"); await expect(pg.get_by_test_id("me-link")).to_have_attribute("aria-current", "page")
        await expect(pg.get_by_test_id("level-card")).to_be_visible()
        switch = pg.get_by_test_id("sound-switch"); await expect(switch).to_have_attribute("aria-checked", "true"); await switch.click(); await expect(switch).to_have_attribute("aria-checked", "false")
        await pg.reload(wait_until="networkidle"); await expect(pg.get_by_test_id("sound-switch")).to_have_attribute("aria-checked", "false")
        log("4 其余页面没有横向溢出；导航三项，点头像进个人页；个人页有等级进度；音效开关关掉后刷新仍是关的 ok")
        await ctx.close(); await br.close()
    log("ISSUES", len(issues)); [log("  ", i) for i in issues[:20]]
asyncio.run(main())
