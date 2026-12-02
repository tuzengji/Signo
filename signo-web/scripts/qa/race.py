"""联机对战（房间 + 同步开始 + 比速度）验收。
用法：python3 race.py <dev|qa> <截图目录>
  dev  本机开发服务 + 通行证替身（http://localhost:3000）
  qa   服务器上的验收实例，经 SSH 隧道和本机 edge.mjs（https://localhost:3443/signo）
"""
import asyncio, random, secrets, sys, time
from playwright.async_api import async_playwright, expect
MODE, OUT = sys.argv[1], sys.argv[2]
B = "http://localhost:3000" if MODE == "dev" else "https://localhost:3443/signo"
issues = []; log = lambda *a: print(*a, flush=True)
EXPECTED = ("/api/pk/room/",)  # 故意去撞满员、不存在的房间时会有 404/409

async def new_player(br, tag, nickname, width=1280):
    ctx = await br.new_context(ignore_https_errors=True, viewport={"width": width, "height": 860})
    pg = await ctx.new_page()
    pg.on("console", lambda m: issues.append(f"[{tag}] console: {m.text[:200]}") if m.type == "error" and "the server responded with a status of 40" not in m.text else None)
    pg.on("pageerror", lambda e: issues.append(f"[{tag}] pageerror: {str(e)[:200]}"))
    pg.on("response", lambda r: issues.append(f"[{tag}] {r.status} {r.request.method} {r.url[len(B):][:90]}") if r.status >= 400 and not any(x in r.url for x in EXPECTED) else None)
    if MODE == "dev":
        phone = "139" + str(int(time.time() * 1000) % 10**7).zfill(7) + str(random.randint(0, 9))
        assert (await pg.request.post(B + "/auth/api/test-login", data={"phone": phone})).ok
    else:
        await ctx.add_cookies([{"name": "__Host-shouyulove_account", "value": f"qa-signo-duel-{tag}-{secrets.token_hex(12)}", "url": "https://localhost:3443/", "secure": True, "httpOnly": True, "sameSite": "Lax"}])
    await pg.goto(B + "/login", wait_until="networkidle")
    await pg.get_by_test_id("nickname-input").fill(nickname); await pg.get_by_test_id("register-submit").click(); await pg.wait_for_url(B + "/")
    return ctx, pg

async def q_index(pg):
    return int(await pg.get_by_test_id("duel-question").first.get_attribute("data-question-index"))

async def answer_key(pg):
    mid = pg.url.split("/pk/match/")[1]
    r = await pg.request.get(f"{B}/api/pk/match/{mid}/answer-key")
    return (await r.json())["answerKey"] if r.ok else None

async def solve_one(pg, key):
    """答对当前这一题。知道答案就直接点；不知道就挨个试，答错等罚停结束。返回答错了几次。"""
    i = await q_index(pg); wrong = 0
    while True:
        btns = pg.locator("[data-testid^=duel-choice-]:not([disabled])")
        if key is not None: await pg.get_by_test_id(f"duel-choice-{key[i]}").click()
        else: await btns.first.click()
        try:
            await pg.wait_for_function("(i) => { const f = document.querySelector('[data-testid=duel-finished]'); const q = document.querySelector('[data-testid=duel-question]'); return f || (q && Number(q.dataset.questionIndex) !== i) || document.querySelector('[data-testid=duel-lock]')?.textContent }", arg=i, timeout=6000)
        except Exception: pass
        if await pg.get_by_test_id("duel-finished").count() or await q_index(pg) != i: return wrong
        wrong += 1
        await pg.wait_for_function("() => !document.querySelector('[data-testid=duel-lock]')?.textContent", timeout=6000)

async def finished(pg, label):
    box = pg.get_by_test_id("duel-finished"); await expect(box).to_be_visible(timeout=15000)
    await pg.wait_for_function("() => !document.body.innerText.includes('奖励结算中')", timeout=12000)
    title = await box.locator(".finish-title").inner_text(); score = (await box.locator(".duel-final").inner_text()).replace("\n", "")
    xp = await box.get_by_test_id("duel-xp-gain").inner_text() if await box.get_by_test_id("duel-xp-gain").count() else (await box.locator(".finish-note").inner_text() if await box.locator(".finish-note").count() else "?")
    log(f"    {label}: {title} {score} {xp}"); return title, score

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctxA, a = await new_player(br, "a", "验收甲"); ctxB, b = await new_player(br, "b", "验收乙", width=390); ctxC, c = await new_player(br, "c", "验收丙")

        # 1 开房间、凭房间号进房间
        await a.goto(B + "/pk", wait_until="networkidle"); await a.screenshot(path=f"{OUT}/pk-entry.png", full_page=True)
        await a.get_by_test_id("pk-room-create").click(); await a.wait_for_url("**/pk/room/*")
        code = (await a.get_by_test_id("room-code").inner_text()).strip(); assert len(code) == 4 and code.isdigit(), code
        await expect(a.get_by_test_id("room-empty")).to_be_visible(); await expect(a.get_by_test_id("room-start")).to_be_disabled()
        await b.goto(B + "/pk", wait_until="networkidle"); await b.get_by_test_id("pk-room-code-input").fill(code); await b.get_by_test_id("pk-room-join").click()
        await b.wait_for_url(f"**/pk/room/{code}"); await expect(b.get_by_test_id("room-wait")).to_be_visible(timeout=8000)
        await expect(a.get_by_test_id("room-guest")).to_contain_text("验收乙", timeout=5000); await expect(a.get_by_test_id("room-start")).to_be_enabled(timeout=5000)
        log(f"1 甲开房间 {code}，乙凭房间号进入，甲那边立刻看到乙 ok")

        # 2 房主改设置，对方同步看到；第三个人进不来；不存在的房间
        await a.get_by_test_id("room-theme-常用语").click(); await a.get_by_test_id("pk-difficulty-leaf").click()
        await expect(b.get_by_test_id("room-settings")).to_have_text("常用语 · 小树叶", timeout=5000)
        await c.goto(B + f"/pk/room/{code}"); await expect(c.get_by_test_id("room-gone")).to_contain_text("已经有两个人", timeout=8000)
        missing = next(x for x in ("0000", "0001", "0002") if x != code)
        await c.goto(B + f"/pk/room/{missing}"); await expect(c.get_by_test_id("room-gone")).to_contain_text("没有这个房间", timeout=8000)
        await a.screenshot(path=f"{OUT}/room-host.png", full_page=True); await b.screenshot(path=f"{OUT}/room-guest.png", full_page=True)
        log("2 房主改主题和难度后对方同步；第三人被挡在门外；不存在的房间有提示 ok")

        # 3 同步开始
        await a.get_by_test_id("room-start").click()
        await a.wait_for_url("**/pk/match/**", timeout=10000); await b.wait_for_url("**/pk/match/**", timeout=10000)
        assert a.url.split("/pk/match/")[1] == b.url.split("/pk/match/")[1]
        await expect(b.get_by_test_id("duel-countdown")).to_be_visible(timeout=5000); await b.screenshot(path=f"{OUT}/countdown.png")
        async def first_q(pg):
            await pg.get_by_test_id("duel-question").first.wait_for(timeout=15000); return time.monotonic()
        ta, tb = await asyncio.gather(first_q(a), first_q(b))
        log(f"3 两边都看到倒计时，第一题出现的时间差 {abs(ta - tb) * 1000:.0f} ms ok")

        # 4 比速度：乙先故意答错一次看罚停；甲一路答完，乙那边实时看到甲的进度
        key = await answer_key(a)
        log(f"    {'有标准答案（开发模式）' if key else '没有标准答案（正式构建），靠试'}")
        if key:
            wrong_choice = (key[0] + 1) % 4; await b.get_by_test_id(f"duel-choice-{wrong_choice}").click()
            await expect(b.get_by_test_id("duel-lock")).to_contain_text("秒后再选", timeout=3000); t = time.monotonic()
            await expect(b.get_by_test_id("duel-choice-0").or_(b.get_by_test_id("duel-choice-1")).first).to_be_disabled()
            await b.screenshot(path=f"{OUT}/locked.png")
            await b.wait_for_function("() => !document.querySelector('[data-testid=duel-lock]')?.textContent", timeout=6000); lock = time.monotonic() - t
            await expect(b.get_by_test_id(f"duel-choice-{wrong_choice}")).to_be_disabled(); await expect(b.get_by_test_id(f"duel-choice-{key[0]}")).to_be_enabled()
            log(f"    乙答错：全部选项停 {lock:.1f} 秒，之后那个错的选项不能再选")
        else:
            w = await solve_one(b, None); log(f"    乙答第 1 题，试错 {w} 次")
        lat = []; mistakes = 0
        for i in range(15):
            before = await b.get_by_test_id("duel-score-opponent").inner_text(); mistakes += await solve_one(a, key); t = time.monotonic()
            if i < 14:
                await b.wait_for_function("(s) => document.querySelector('[data-testid=duel-score-opponent]')?.textContent !== s", arg=before, timeout=5000); lat.append((time.monotonic() - t) * 1000)
            if i == 6: await a.screenshot(path=f"{OUT}/race-a.png"); await b.screenshot(path=f"{OUT}/race-b.png")
        ra = await finished(a, "甲"); rb = await finished(b, "乙"); await a.screenshot(path=f"{OUT}/finish-a.png"); await b.screenshot(path=f"{OUT}/finish-b.png")
        assert "获胜" in ra[0] and "对方先答完" in rb[0] and ra[1].startswith("15:") and rb[1].endswith(":15"), (ra, rb)
        lat.sort(); log(f"4 甲先答完 15 题获胜（答错 {mistakes} 次），对局立刻结束；乙看到甲进度的延迟 中位 {lat[len(lat)//2]:.0f} ms，最大 {lat[-1]:.0f} ms ok")

        # 5 再来一局：只有甲回房间时不能开始；乙回来后开始。中途甲刷新，乙弃权
        await a.get_by_test_id("duel-again").click(); await a.wait_for_url(f"**/pk/room/{code}")
        await expect(a.get_by_test_id("room-guest")).to_contain_text("还没回到房间", timeout=5000); await expect(a.get_by_test_id("room-start")).to_be_disabled()
        await b.get_by_test_id("duel-again").click(); await b.wait_for_url(f"**/pk/room/{code}")
        await expect(a.get_by_test_id("room-start")).to_be_enabled(timeout=5000); await expect(b.get_by_test_id("room-settings")).to_have_text("常用语 · 小树叶")
        await a.get_by_test_id("room-start").click(); await asyncio.gather(first_q(a), first_q(b))
        key = await answer_key(a)
        for _ in range(3): await solve_one(a, key)
        await solve_one(b, key)
        await a.reload(wait_until="domcontentloaded"); await a.get_by_test_id("duel-question").first.wait_for(timeout=10000)
        assert await q_index(a) == 3 and (await a.get_by_test_id("duel-score-opponent").inner_text()).startswith("1/"), "state after reload"
        await solve_one(a, key); await expect(b.get_by_test_id("duel-score-opponent")).to_have_text("4/15", timeout=5000)
        await b.get_by_role("button", name="弃权").click()
        ra = await finished(a, "甲"); rb = await finished(b, "乙"); assert "对方退出" in ra[0] and "你已退出" in rb[0], (ra, rb)
        log("5 回房间再来一局（对手没回来时不能开始）；刷新后回到原进度并继续收到推送；弃权后对方获胜 ok")

        # 6 房主离开，房间关闭
        await a.get_by_test_id("duel-again").click(); await a.wait_for_url(f"**/pk/room/{code}"); await b.get_by_test_id("duel-again").click(); await b.wait_for_url(f"**/pk/room/{code}")
        await expect(b.get_by_test_id("room-wait")).to_be_visible(timeout=5000)
        await a.get_by_test_id("room-leave").click(); await a.wait_for_url(B + "/pk")
        await expect(b.get_by_test_id("room-gone")).to_contain_text("房主关了房间", timeout=5000)
        log("6 房主离开后，对方看到房间已关 ok")

        # 7 战绩
        for pg, name in ((a, "甲"), (b, "乙")):
            await pg.goto(B + "/pk", wait_until="networkidle")
            rows = await pg.locator(".duel-hub .rank").count(); quota = (await pg.locator(".quota").inner_text()).replace("\n", " ")
            log(f"    {name}：{quota}；战绩 {rows} 条")
        await a.screenshot(path=f"{OUT}/pk-after.png", full_page=True)
        for ctx in (ctxA, ctxB, ctxC): await ctx.close()
        await br.close()
    log("ISSUES", len(issues)); [log("  ", i) for i in issues[:20]]
asyncio.run(main())
