"""资料（头像、昵称、个人签名）验收。
用法：python3 profile.py <dev|qa> <截图目录>，两种方式的含义同 race.py。
"""
import asyncio, random, secrets, sys, time
from playwright.async_api import async_playwright, expect
MODE, OUT = sys.argv[1], sys.argv[2]
B = "http://localhost:3000" if MODE == "dev" else "https://localhost:3443/Handingo"
issues = []; log = lambda *a: print(*a, flush=True)

async def sign_in(ctx, pg, tag, nickname):
    if MODE == "dev":
        phone = "139" + str(int(time.time() * 1000) % 10**7).zfill(7) + str(random.randint(0, 9))
        assert (await pg.request.post(B + "/auth/api/test-login", data={"phone": phone})).ok
    else:
        await ctx.add_cookies([{"name": "__Host-shouyulove_account", "value": f"qa-handingo-duel-{tag}-{secrets.token_hex(12)}", "url": "https://localhost:3443/", "secure": True, "httpOnly": True, "sameSite": "Lax"}])
    await pg.goto(B + "/login", wait_until="networkidle")
    await pg.get_by_test_id("nickname-input").fill(nickname); await pg.get_by_test_id("register-submit").click(); await pg.wait_for_url(B + "/")

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for w, h in [(1280, 860), (390, 844)]:
            ctx = await br.new_context(ignore_https_errors=True, viewport={"width": w, "height": h}); pg = await ctx.new_page()
            pg.on("pageerror", lambda e: issues.append(f"[{w}] pageerror: {str(e)[:200]}"))
            pg.on("response", lambda r: issues.append(f"[{w}] {r.status} {r.request.method} {r.url[len(B):][:90]}") if r.status >= 400 else None)
            await sign_in(ctx, pg, f"p{w}", "验收猫")
            await pg.goto(B + "/me", wait_until="networkidle")
            await expect(pg.locator(".profile .avatar")).to_have_attribute("data-avatar", "cat-orange")
            assert await pg.locator(".profile .avatar img").evaluate("i => i.complete && i.naturalWidth > 0"), "avatar image did not load"
            await pg.get_by_test_id("me-edit").click(); await pg.wait_for_url(B + "/me/edit")
            await expect(pg.get_by_test_id("avatar-cat-orange")).to_have_attribute("aria-pressed", "true")
            await pg.get_by_test_id("avatar-species-dog").click(); await pg.get_by_test_id("avatar-dog-shiba").click(); await expect(pg.get_by_test_id("avatar-current")).to_have_text("柴犬")
            # 图片是一张张加载的，等它们都到了再看（网络慢时刚点完还没到齐）
            await pg.wait_for_function("() => { const els = [...document.querySelectorAll('.avatar-picker .avatar img')]; return els.length >= 8 && els.every(i => i.complete && i.naturalWidth > 0) }", timeout=20000)
            await pg.get_by_test_id("profile-nickname").fill("验收小猫"); await pg.get_by_test_id("profile-bio").fill("每天学会一个手语")
            await pg.screenshot(path=f"{OUT}/edit-{w}.png", full_page=True)
            await pg.get_by_test_id("profile-save").click(); await pg.wait_for_url(B + "/me")
            await expect(pg.get_by_test_id("me-nickname")).to_have_text("验收小猫"); await expect(pg.get_by_test_id("me-bio")).to_have_text("每天学会一个手语")
            await expect(pg.locator(".profile .avatar")).to_have_attribute("data-avatar", "dog-shiba")
            if w >= 900: await expect(pg.locator(".topbar .avatar")).to_have_attribute("data-avatar", "dog-shiba")
            await pg.screenshot(path=f"{OUT}/me-{w}.png")
            code = (await pg.locator(".code").first.inner_text()).strip()
            guest_ctx = await br.new_context(ignore_https_errors=True, viewport={"width": w, "height": h}); guest = await guest_ctx.new_page()
            await guest.goto(B + f"/profile/{code}", wait_until="networkidle")
            await expect(guest.locator(".profile-name")).to_have_text("验收小猫"); await expect(guest.get_by_test_id("profile-bio-text")).to_have_text("每天学会一个手语")
            await expect(guest.locator(".profile .avatar")).to_have_attribute("data-avatar", "dog-shiba"); await guest.screenshot(path=f"{OUT}/public-{w}.png")
            r = await guest.request.patch(B + "/api/me/profile", data={"nickname": "游客"}); assert r.status == 401, r.status
            await guest_ctx.close()
            r = await pg.request.patch(B + "/api/me/profile", data={"avatar": "dog"}); assert r.status == 400, r.status
            r = await pg.request.patch(B + "/api/me/profile", data={"nickname": "字" * 21}); assert r.status == 400, r.status
            issues[:] = [i for i in issues if "/api/me/profile" not in i]
            over = await pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"); assert over <= 1, over
            log(f"{w}: 默认橘猫；换动物、选品种（柴犬），改昵称和签名后个人页和公开主页都更新；游客和不合法的输入被拒绝 ok")
            await ctx.close()
        await br.close()
    log("ISSUES", len(issues)); [log("  ", i) for i in issues[:20]]
asyncio.run(main())
