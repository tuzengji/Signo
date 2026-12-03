"""联机对战（房间 + 同步开始 + 计分比拼）验收。
用法：python3 race.py <dev|qa> <截图目录>
  dev  本机开发服务 + 通行证替身（http://localhost:3000）
  qa   服务器上的验收实例，经 SSH 隧道和本机 edge.mjs（https://localhost:3443/Handingo）
"""
import asyncio, random, secrets, sys, time
from playwright.async_api import async_playwright, expect
MODE, OUT = sys.argv[1], sys.argv[2]
B = "http://localhost:3000" if MODE == "dev" else "https://localhost:3443/Handingo"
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
        await ctx.add_cookies([{"name": "__Host-shouyulove_account", "value": f"qa-handingo-duel-{tag}-{secrets.token_hex(12)}", "url": "https://localhost:3443/", "secure": True, "httpOnly": True, "sameSite": "Lax"}])
    await pg.goto(B + "/login", wait_until="networkidle")
    await pg.get_by_test_id("nickname-input").fill(nickname); await pg.get_by_test_id("register-submit").click(); await pg.wait_for_url(B + "/")
    return ctx, pg

async def q_index(pg):
    return int(await pg.get_by_test_id("duel-question").first.get_attribute("data-question-index"))

async def answer_key(pg):
    mid = pg.url.split("/pk/match/")[1]
    r = await pg.request.get(f"{B}/api/pk/match/{mid}/answer-key")
    return (await r.json())["answerKey"] if r.ok else None

UNTIMED = []  # 每次作答：(是不是视频题, 这题的加减分)

async def answer_one(pg, key, right=True, wait_on_video=False):
    """答当前这一题（每题只能答一次）。知道答案时按 right 答对或故意答错；不知道就点第一个。返回这一题的加减分。"""
    i = await q_index(pg)
    untimed = await pg.get_by_test_id("duel-untimed").count() > 0
    if untimed and wait_on_video: await pg.wait_for_timeout(1600)
    choice = (key[i] if right else (key[i] + 1) % 4) if key is not None else 0
    await pg.get_by_test_id(f"duel-choice-{choice}").click()
    await pg.wait_for_function("(i) => { const q = document.querySelector('[data-testid=duel-question]'); const b = document.querySelector('[data-testid^=duel-choice-]'); return document.querySelector('[data-testid=duel-finished]') || document.querySelector('[data-testid=duel-waiting]') || (q && Number(q.dataset.questionIndex) !== i && b && !b.disabled) }", arg=i, timeout=8000)
    gain = pg.get_by_test_id("duel-gain")
    delta = int((await gain.inner_text()).replace("+", "")) if await gain.count() else 0
    UNTIMED.append((untimed, delta))
    return delta

async def score(pg, who="self"): return int(await pg.get_by_test_id(f"duel-score-{who}").inner_text())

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
        assert await a.locator("[data-testid^=room-theme-]").count() == 0, "there should be no theme to pick"
        await a.get_by_test_id("pk-difficulty-leaf").click()
        await expect(b.get_by_test_id("room-settings")).to_have_text("小树叶", timeout=5000)
        await c.goto(B + f"/pk/room/{code}"); await expect(c.get_by_test_id("room-gone")).to_contain_text("已经有两个人", timeout=8000)
        missing = next(x for x in ("0000", "0001", "0002") if x != code)
        await c.goto(B + f"/pk/room/{missing}"); await expect(c.get_by_test_id("room-gone")).to_contain_text("没有这个房间", timeout=8000)
        await a.screenshot(path=f"{OUT}/room-host.png", full_page=True); await b.screenshot(path=f"{OUT}/room-guest.png", full_page=True)
        log("2 没有主题可选，房主改难度后对方同步；第三人被挡在门外；不存在的房间有提示 ok")

        # 3 同步开始
        await a.get_by_test_id("room-start").click()
        await a.wait_for_url("**/pk/match/**", timeout=10000); await b.wait_for_url("**/pk/match/**", timeout=10000)
        assert a.url.split("/pk/match/")[1] == b.url.split("/pk/match/")[1]
        await expect(b.get_by_test_id("duel-countdown")).to_be_visible(timeout=5000); await b.screenshot(path=f"{OUT}/countdown.png")
        async def first_q(pg):
            await pg.get_by_test_id("duel-question").first.wait_for(timeout=15000); return time.monotonic()
        ta, tb = await asyncio.gather(first_q(a), first_q(b))
        log(f"3 两边都看到倒计时，第一题出现的时间差 {abs(ta - tb) * 1000:.0f} ms ok")

        # 4 计分：答对加分、答错扣分、速度加分；各做各的，两人都答完后比总分
        key = await answer_key(a)
        log(f"    {'有标准答案（开发模式）' if key else '没有标准答案（正式构建），每题点第一个选项'}")
        d = await answer_one(b, key, right=False); sb = await score(b)
        if key: assert d == -5 and sb == -5, (d, sb)
        log(f"    乙第 1 题{'故意答错' if key else '作答'}：{d:+d} 分，直接进第 2 题")
        gains = []; lat = []
        for i in range(15):
            before = await b.get_by_test_id("duel-score-opponent-progress").get_attribute("data-answered"); g = await answer_one(a, key, wait_on_video=True); gains.append(g); t0 = time.monotonic()
            await b.wait_for_function("(s) => document.querySelector('[data-testid=duel-score-opponent-progress]')?.dataset.answered !== s", arg=before, timeout=5000); lat.append((time.monotonic() - t0) * 1000)
            if i == 6: await a.screenshot(path=f"{OUT}/race-a.png"); await b.screenshot(path=f"{OUT}/race-b.png")
        total_a = await score(b, "opponent"); assert total_a == sum(gains), (total_a, gains)
        assert all(g == -5 or 10 <= g <= 15 for g in gains), gains
        if key: assert all(g >= 10 for g in gains), gains
        log(f"    甲 15 题的加减分：{gains}，合计 {total_a}，乙那边看到的甲的分数一致")
        videos = [d for u, d in UNTIMED[-15:] if u]; assert all(d in (15, -5) for d in videos), videos
        log(f"    其中视频题 {len(videos)} 道（每道故意等 1.6 秒再答）：答对的都拿满 15 分，没有随时间减分")
        # 甲先答完：对局不结束，甲等乙，乙看到剩余时间
        await expect(a.get_by_test_id("duel-waiting")).to_be_visible(timeout=5000); await expect(b.get_by_test_id("duel-grace")).to_contain_text("还剩", timeout=5000)
        await a.screenshot(path=f"{OUT}/waiting-a.png"); await b.screenshot(path=f"{OUT}/grace-b.png")
        if key: await b.wait_for_timeout(2600)  # 乙慢一点，速度分应该变少
        slow = await answer_one(b, key)
        if key: assert slow == 15 if UNTIMED[-1][0] else 10 <= slow <= 13, slow
        for i in range(2, 15): await answer_one(b, key)
        ra = await finished(a, "甲"); rb = await finished(b, "乙"); await a.screenshot(path=f"{OUT}/finish-a.png"); await b.screenshot(path=f"{OUT}/finish-b.png")
        sa = [int(x) for x in ra[1].split(":")]; sb2 = [int(x) for x in rb[1].split(":")]; assert sa == sb2[::-1] and sa[0] == total_a, (sa, sb2, total_a)
        want = ("获胜", "惜败") if sa[0] > sa[1] else ("惜败", "获胜") if sa[0] < sa[1] else ("平局", "平局")
        assert want[0] in ra[0] and want[1] in rb[0], (ra, rb)
        lat.sort(); log(f"4 两人都答完后才收局，分数高的人获胜（{sa[0]}:{sa[1]}）；乙看到甲进度的延迟 中位 {lat[len(lat)//2]:.0f} ms，最大 {lat[-1]:.0f} ms ok")

        # 5 再来一局：只有甲回房间时不能开始；乙回来后开始。中途甲刷新，乙弃权
        await a.get_by_test_id("duel-again").click(); await a.wait_for_url(f"**/pk/room/{code}")
        await expect(a.get_by_test_id("room-guest")).to_contain_text("还没回到房间", timeout=5000); await expect(a.get_by_test_id("room-start")).to_be_disabled()
        await b.get_by_test_id("duel-again").click(); await b.wait_for_url(f"**/pk/room/{code}")
        await expect(a.get_by_test_id("room-start")).to_be_enabled(timeout=5000); await expect(b.get_by_test_id("room-settings")).to_have_text("小树叶")
        await a.get_by_test_id("room-start").click(); await asyncio.gather(first_q(a), first_q(b))
        key = await answer_key(a)
        for _ in range(3): await answer_one(a, key)
        await answer_one(b, key)
        # 等乙这一题的进度推到甲这边，再记下两边的分数
        await expect(a.get_by_test_id("duel-score-opponent-progress")).to_have_attribute("data-answered", "1", timeout=5000)
        mine, theirs = await score(a), await score(a, "opponent")
        await a.reload(wait_until="domcontentloaded"); await a.get_by_test_id("duel-question").first.wait_for(timeout=10000)
        assert await q_index(a) == 3 and (await score(a), await score(a, "opponent")) == (mine, theirs), "state after reload"
        await answer_one(a, key); await expect(b.get_by_test_id("duel-score-opponent-progress")).to_have_attribute("data-answered", "4", timeout=5000)
        await b.get_by_role("button", name="弃权").click()
        ra = await finished(a, "甲"); rb = await finished(b, "乙"); assert "对方退出" in ra[0] and "你已退出" in rb[0], (ra, rb)
        log("5 回房间再来一局（对手没回来时不能开始）；刷新后题号和双方分数都还在，并继续收到推送；弃权后对方获胜 ok")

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
