"""好友验收：两个人互加好友，看本周排行，聊天、加油、邀请对战，比一比，删除好友。
用法：python3 friends.py <dev|qa> <截图目录> [甲的屏幕宽度，默认 390]，两种方式的含义同 race.py。
"""
import asyncio, random, secrets, sys, time
from playwright.async_api import async_playwright, expect
MODE, OUT = sys.argv[1], sys.argv[2]
WIDTH = int(sys.argv[3]) if len(sys.argv) > 3 else 390
B = "http://localhost:3000" if MODE == "dev" else "https://localhost:3443/Handingo"
issues = []; log = lambda *a: print(*a, flush=True)
EXPECTED = ("/api/friends/",)  # 删除好友之后故意再发一条，会有 403
overflow = "document.documentElement.scrollWidth - document.documentElement.clientWidth"

async def new_player(br, tag, nickname, width):
    ctx = await br.new_context(ignore_https_errors=True, viewport={"width": width, "height": 844})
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

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ca, a = await new_player(br, "fa", "验收好友甲", WIDTH)
        cb, b = await new_player(br, "fb", "验收好友乙", 1280)

        # 1 好友不在导航里，从个人页进去；一开始没有好友；乙输入甲的好友码，两边就都是好友了
        assert await a.locator(".tabbar .tab", has_text="好友").count() == 0
        await a.get_by_test_id("me-link").click(); await a.wait_for_url(B + "/me"); await a.get_by_test_id("me-friends-link").click(); await a.wait_for_url(B + "/friends"); await expect(a.get_by_test_id("friends-empty")).to_be_visible()
        code_a = (await a.get_by_test_id("my-friend-code").inner_text()).strip()
        await b.goto(B + "/friends", wait_until="networkidle"); code_b = (await b.get_by_test_id("my-friend-code").inner_text()).strip()
        await b.get_by_test_id("friend-code-input").fill(code_a); await b.get_by_test_id("friend-add").click()
        await expect(b.get_by_test_id("friend-row")).to_have_count(1); await expect(b.get_by_test_id("friend-row")).to_contain_text("验收好友甲")
        await a.reload(wait_until="networkidle"); await expect(a.get_by_test_id("friend-row")).to_have_count(1); await expect(a.get_by_test_id("friend-board").locator("li")).to_have_count(2)
        await a.wait_for_timeout(500); await a.screenshot(path=f"{OUT}/friends-board.png"); assert await a.evaluate(overflow) <= 1
        log("1 好友从个人页进去（导航里没有这一栏）；乙输入甲的好友码后，两边的本周排行里都有对方 ok")

        # 2 甲给乙发消息：乙的好友页和导航上出现未读数；乙点进去看到消息，未读数消失
        await a.get_by_test_id("friend-row").click(); await a.wait_for_url(B + "/friends/" + code_b); await expect(a.get_by_test_id("chat")).to_be_visible()
        assert await a.locator(".tabbar").count() == 0, "the chat page should hide the tab bar"
        await a.get_by_test_id("chat-input").fill("你好，一起学手语吧"); await a.get_by_test_id("chat-send").click()
        await expect(a.get_by_test_id("chat-message")).to_have_count(1); await expect(a.get_by_test_id("chat-input")).to_have_value("")
        await b.reload(wait_until="networkidle"); await expect(b.get_by_test_id("friend-unread")).to_have_text("1"); await expect(b.get_by_test_id("me-unread")).to_have_text("1")
        await expect(b.get_by_test_id("friend-row")).to_contain_text("你好，一起学手语吧")
        await b.get_by_test_id("friend-row").click(); await b.wait_for_url(B + "/friends/" + code_a); await expect(b.get_by_test_id("chat-message")).to_contain_text("你好，一起学手语吧")
        log("2 甲发的消息：乙的好友页和右上角头像上有未读数，点进去能看到 ok")

        # 3 乙回一句、点「加油」：甲不用刷新，几秒内就看到
        await b.get_by_test_id("chat-input").fill("好呀"); await b.get_by_test_id("chat-input").press("Enter")
        await expect(a.get_by_test_id("chat-message")).to_have_count(2, timeout=10000)
        await b.get_by_test_id("chat-cheer-button").click(); await expect(b.get_by_test_id("chat-cheer")).to_have_count(1)
        await expect(a.get_by_test_id("chat-cheer")).to_have_count(1, timeout=10000); await expect(a.get_by_test_id("chat-cheer")).to_contain_text("给你加油")
        await a.wait_for_timeout(400); await a.screenshot(path=f"{OUT}/friends-chat.png"); assert await a.evaluate(overflow) <= 1
        box = await a.get_by_test_id("chat-input").bounding_box(); assert box and box["y"] + box["height"] <= 844, "the composer should stay on screen"
        log("3 乙的回复和「加油」，甲不刷新也在几秒内收到；手机上输入框一直在屏幕里 ok")

        # 4 甲邀请对战：甲进了房间，乙在聊天里看到邀请，点「加入」进同一个房间
        await a.get_by_test_id("chat-invite-button").click(); await a.wait_for_url("**/pk/room/**"); room = a.url.rsplit("/", 1)[1]
        await expect(b.get_by_test_id("chat-invite")).to_have_count(1, timeout=10000); await expect(b.get_by_test_id("chat-invite")).to_contain_text(room)
        await b.get_by_test_id("chat-invite").get_by_role("link", name="加入").click(); await b.wait_for_url(B + "/pk/room/" + room)
        await expect(a.get_by_text("验收好友乙").first).to_be_visible(timeout=10000)
        log(f"4 邀请对战：乙从聊天里的邀请进了甲开的房间 {room} ok")

        # 5 公开主页上的「和你比一比」，排行榜可以只看好友
        await b.goto(B + "/profile/" + code_a, wait_until="networkidle"); await expect(b.get_by_test_id("friend-compare")).to_be_visible(); await expect(b.get_by_test_id("profile-chat")).to_be_visible()
        await b.wait_for_timeout(400); await b.screenshot(path=f"{OUT}/friends-compare.png")
        await b.goto(B + "/leaderboard?scope=friends", wait_until="networkidle"); await expect(b.locator(".ranks .rank")).to_have_count(2)
        log("5 公开主页上有「和你比一比」和「发消息」；排行榜可以只看好友 ok")

        # 6 乙删除好友：两边都不再是好友，甲再发消息发不出去
        await b.goto(B + "/profile/" + code_a, wait_until="networkidle"); await b.get_by_test_id("friend-remove").click(); await b.get_by_test_id("friend-remove-confirm").click()
        await b.wait_for_url(B + "/friends"); await expect(b.get_by_test_id("friends-empty")).to_be_visible()
        assert (await a.request.post(f"{B}/api/friends/{code_b}/messages", data={"kind": "text", "body": "还在吗"})).status == 403
        await a.goto(B + "/friends/" + code_b); await a.wait_for_url(B + "/friends"); await expect(a.get_by_test_id("friends-empty")).to_be_visible()
        assert (await a.request.post(f"{B}/api/friends/{code_b}/messages", data={"kind": "text", "body": ""})).status in (400, 403)
        log("6 删除好友后两边都不在对方的列表里，也发不了消息 ok")
        await ca.close(); await cb.close(); await br.close()
    log("ISSUES", len(issues)); [log("  ", i) for i in issues[:20]]
asyncio.run(main())
