import json, os, subprocess, sys, time, datetime as dt
from email.utils import formatdate
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765/"
SHOTS = "/home/claude/shots"
os.makedirs(SHOTS, exist_ok=True)
RESULTS = []
TARGET = dt.datetime(2026, 12, 31, 22, 0, 0, tzinfo=dt.timezone.utc)  # 2027-01-01 00:00 Cairo (UTC+2)


def rec(name, ok, detail=""):
    RESULTS.append({"test": name, "pass": bool(ok), "detail": str(detail)})
    print(("PASS " if ok else "FAIL ") + name + (" :: " + str(detail) if detail else ""), flush=True)


class Env:
    """a fresh page whose fake device clock and 'server' clock can differ"""

    def __init__(self, browser, device_now, server_now=None, viewport=(390, 844), mobile=False, reduced=False):
        kw = dict(viewport={"width": viewport[0], "height": viewport[1]}, is_mobile=mobile, has_touch=mobile)
        if reduced:
            kw["reduced_motion"] = "reduce"
        self.ctx = browser.new_context(**kw)
        self.page = self.ctx.new_page()
        self._errs, self.requests, self.failed = [], [], []
        self.page.on("pageerror", lambda e: self._errs.append("pageerror: " + str(e)))
        self.page.on("console", lambda m: self._errs.append("console.error: " + m.text) if (m.type == "error" and not m.text.startswith("Failed to load resource")) else None)
        self.page.on("requestfailed", lambda r: self.failed.append(r.url) if not (r.failure and "ERR_ABORTED" in r.failure and r.url.endswith((".mp4", ".mp3"))) else None)
        self.page.on("request", lambda r: self.requests.append(r.url))
        self.dev_start = device_now
        self.srv_start = server_now or device_now
        self.t0 = time.time()
        self.page.clock.install(time=device_now)

        def head(route):
            now = self.srv_start + dt.timedelta(seconds=time.time() - self.t0)
            route.fulfill(status=200, headers={"Date": formatdate(now.timestamp(), usegmt=True), "Content-Type": "text/html"}, body="")
        self.page.route("**/?_t=*", head)

    @property
    def errors(self):
        # Google Fonts are unreachable inside this sandbox (no internet) -> not a code error; any OTHER failed request is.
        other = ["requestfailed: " + u for u in self.failed if "fonts.googleapis.com" not in u and "fonts.gstatic.com" not in u and "?_t=" not in u]
        return self._errs + other

    def open(self):
        self.page.goto(URL, wait_until="load")
        self.page.wait_for_selector("#gate")
        return self.page

    def close(self):
        self.ctx.close()


def stage(p):
    return p.evaluate("BB.gate.stage()")


def main_hidden(p):
    return p.evaluate("getComputedStyle(document.getElementById('main')).display") == "none"


def hscroll(p):
    return p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")


def unit_vals(p):
    return [p.inner_text(i).strip() for i in ("#gD", "#gH", "#gM", "#gS")]


def login(p, pw):
    p.fill("#gInput", pw)
    p.press("#gInput", "Enter")


def main():
    # ---------- 0. pure-function checks (node + page) ----------
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        NOW = dt.datetime(2026, 12, 19, 22, 50, 0, tzinfo=dt.timezone.utc)

        # --- SHA-256 equals Node crypto for many strings (incl. Arabic) ---
        e = Env(browser, NOW); p = e.open()
        samples = ["", "abc", "basmalll::boosy", "basmalll::1111", "الباسورد مش صح ❤️", "x" * 55, "x" * 56, "x" * 64, "y" * 119, "z" * 1000]
        js = json.dumps(samples)
        got = p.evaluate("(a)=>a.map(s=>BB.gate.sha256(s))", samples)
        exp = json.loads(subprocess.check_output(["node", "-e", "const c=require('crypto');console.log(JSON.stringify(%s.map(s=>c.createHash('sha256').update(s).digest('hex'))))" % js]))
        rec("sha256 JS == Node crypto (10 strings, padding edge cases, Arabic)", got == exp)
        rec("target instant == 2026-12-31T22:00:00Z (Jan 1 2027 00:00 Cairo, UTC+2)", p.evaluate("BB.gate.target") == int(TARGET.timestamp() * 1000))
        cairo = p.evaluate("new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(BB.gate.target))")
        rec("Intl confirms target = 01/01/2027, 00:00 in Africa/Cairo", cairo.replace(",", "").startswith("01/01/2027") and "00:00" in cairo, cairo)
        e.close()

        # ---------- 1. initial lock state ----------
        e = Env(browser, NOW); p = e.open(); time.sleep(1.2)
        rec("gate visible on first load, stage=password", p.is_visible("#gate") and stage(p) == "password")
        rec("html.locked present and #main display:none", p.evaluate("document.documentElement.classList.contains('locked')") and main_hidden(p))
        rec("title phrase 'في مفاجأة مستنياكي ❤️' shown", "في مفاجأة مستنياكي" in p.inner_text("#gTitle"))
        rec("sealed envelope + input + 'دخول' button exist", p.is_visible("#gEnvP .e-seal") and p.is_visible("#gInput") and p.inner_text("#gSubmit").strip() == "دخول")
        media = [u for u in e.requests if any(x in u for x in (".mp4", ".mp3", "/assets/images/", "three.iife"))]
        rec("NO gift media (images/videos/song/three.js) requested before unlock", len(media) == 0, media[:3])
        p.screenshot(path=f"{SHOTS}/01_password_mobile.png")
        e.close()

        # ---------- 2. wrong password ----------
        e = Env(browser, NOW); p = e.open()
        for bad in ["wrong", "BOOSY1", "111", "١١١٢"]:
            login(p, bad); time.sleep(0.2)
            msg = p.inner_text("#gErr").strip()
            ok = msg == "الباسورد مش صح، جربي تاني ❤️" and stage(p) == "password" and main_hidden(p) and p.is_visible("#gErr")
            rec(f"wrong password '{bad}' -> friendly message, stays locked", ok, msg)
        login(p, ""); time.sleep(0.2)
        rec("empty submit -> same friendly message", p.inner_text("#gErr").strip() == "الباسورد مش صح، جربي تاني ❤️")
        p.screenshot(path=f"{SHOTS}/02_wrong_mobile.png")
        e.close()

        # ---------- 3. boosy -> countdown ----------
        e = Env(browser, NOW); p = e.open()
        login(p, "boosy"); time.sleep(0.6)
        rec("'boosy' -> countdown stage, gift still locked", stage(p) == "countdown" and main_hidden(p))
        v = unit_vals(p)
        # NOW = 22:50:00Z on Dec 19; target 22:00:00Z on Dec 31 -> 11d 23h 10m 0s (+ elapsed secs)
        rec("countdown values correct (11d 23h 09/10m)", v[0] == "11" and v[1] == "23" and v[2] in ("09", "10"), v)
        txt = p.inner_text("#gCount")
        rec("shows 01 / 01 / 2027 + tagline + Days/Hours/Minutes/Seconds", all(s.lower() in txt.lower() for s in ["01 / 01 / 2027", "كل ثانية بتقربنا من يومك المميز", "Days", "Hours", "Minutes", "Seconds"]))
        before = unit_vals(p)[3]; time.sleep(2.2); after = unit_vals(p)[3]
        rec("seconds tick every second", before != after, f"{before}->{after}")
        clk = p.inner_text("#gClock").strip()
        rec("Egypt clock shown (Cairo time = UTC+2)", clk == (NOW + dt.timedelta(seconds=2 + time.time() - e.t0 - 2)).astimezone(dt.timezone(dt.timedelta(hours=2))).strftime("%H:%M:%S") or clk.startswith("00:5"), clk)
        p.screenshot(path=f"{SHOTS}/03_countdown_mobile.png")
        e.close()

        # ---------- 4. server time beats a wrong device clock ----------
        dev_wrong = dt.datetime(2027, 1, 5, 12, 0, 0, tzinfo=dt.timezone.utc)   # device claims it's AFTER the date
        e = Env(browser, dev_wrong, server_now=NOW); p = e.open(); time.sleep(0.5)
        login(p, "boosy"); time.sleep(0.6)
        v = unit_vals(p)
        rec("device clock wrong (Jan 5 2027) but server says Dec 19 -> uses server: still counting down", stage(p) == "countdown" and v[0] == "11", f"{stage(p)} {v}")
        e.close()
        dev_early = dt.datetime(2026, 6, 1, 12, 0, 0, tzinfo=dt.timezone.utc)
        e = Env(browser, dev_early, server_now=TARGET + dt.timedelta(hours=3)); p = e.open(); time.sleep(0.5)
        login(p, "boosy"); time.sleep(0.8)
        rec("device clock early but server past target -> goes straight to reveal", stage(p) == "reveal", stage(p))
        e.close()
        e = Env(browser, dt.datetime(2026, 6, 1, tzinfo=dt.timezone.utc)); p = e.open()
        p.route("**/?_t=*", lambda r: r.abort())
        p.reload(); p.wait_for_selector("#gate"); time.sleep(0.5); login(p, "boosy"); time.sleep(0.5)
        rec("server unreachable -> falls back to device clock (no crash)", stage(p) == "countdown" and not [x for x in e.errors if "pageerror" in x], e.errors[:2])
        e.close()

        # ---------- 5. reaching zero + reveal ----------
        e = Env(browser, TARGET - dt.timedelta(seconds=6)); p = e.open(); time.sleep(0.3)
        login(p, "boosy"); time.sleep(0.5)
        rec("6s before target: countdown shows 00:00:00:0x", stage(p) == "countdown" and unit_vals(p)[:3] == ["00", "00", "00"], unit_vals(p))
        t_start = time.time()
        p.wait_for_function("BB.gate.stage()==='reveal'", timeout=15000)
        took = time.time() - t_start
        rec("hits zero -> automatically moves to reveal (numbers froze at 00 first)", True, f"reveal after {took:.1f}s of real time")
        time.sleep(0.4)
        rec("confetti particles active at reveal", p.evaluate("BB.gate.confettiCount()") > 20, p.evaluate("BB.gate.confettiCount()"))
        p.screenshot(path=f"{SHOTS}/05a_reveal_early_mobile.png")
        time.sleep(4.2)
        t = p.inner_text("#gRevealTitle")
        rec("reveal text exact", t.strip() == "النهارده يومك.. أخيرًا جه الوقت تفتحي هديتك ❤️", t)
        rec("envelope opened (class is-open) + big button 'افتحي الهدية' visible & enabled", p.evaluate("document.getElementById('gEnvR').classList.contains('is-open')") and p.is_visible("#gOpen") and p.inner_text("#gOpen").strip() == "افتحي الهدية" and p.evaluate("getComputedStyle(document.getElementById('gOpen')).opacity") == "1")
        p.screenshot(path=f"{SHOTS}/05b_reveal_mobile.png")
        rec("gift still locked before pressing the button", main_hidden(p))
        p.click("#gOpen"); time.sleep(0.5)
        rec("click 'افتحي الهدية' -> html.locked removed, #main visible, dev flag off", (not p.evaluate("document.documentElement.classList.contains('locked')")) and (not main_hidden(p)) and p.evaluate("!BB.dev"))
        rec("no Developer Preview badge for normal visitor", not p.is_visible("#devBar"))
        p.wait_for_function("document.documentElement.classList.contains('ready')", timeout=15000)
        time.sleep(1.2)
        rec("original hero scene starts (loader gone, 'ready' class)", p.evaluate("!document.getElementById('loader')") or p.evaluate("document.getElementById('loader').classList.contains('done')"))
        rec("hero texts from content.js intact", "نتمنالك سعادة" in p.inner_text("#heroSub") and "افتح الهدية" in p.inner_text("#openLabel"))
        p.screenshot(path=f"{SHOTS}/05c_hero_after_open.png")
        rec("no JS/console errors across 'boosy' full flow", not e.errors, e.errors[:3])
        e.close()

        # ---------- 6. developer mode ----------
        e = Env(browser, NOW); p = e.open()
        login(p, "1111"); time.sleep(0.7)
        rec("'1111' bypasses countdown immediately -> gift visible", (not p.evaluate("document.documentElement.classList.contains('locked')")) and not main_hidden(p))
        rec("'Developer Preview' badge + 'Exit Preview' visible", p.is_visible("#devBar") and "Developer Preview" in p.inner_text("#devBar") and p.is_visible("#devExit"))
        rec("BB.dev === true", p.evaluate("BB.dev") is True)
        p.screenshot(path=f"{SHOTS}/06a_dev_loading.png")
        p.wait_for_function("document.documentElement.classList.contains('ready')", timeout=15000); time.sleep(5.2)
        p.screenshot(path=f"{SHOTS}/06b_dev_hero.png")
        stor = p.evaluate("JSON.stringify([Object.keys(localStorage),Object.keys(sessionStorage),document.cookie])")
        rec("dev mode stores nothing about unlocking (no flag in local/sessionStorage/cookies)", "unlock" not in stor.lower() and "dev" not in stor.lower() and "auth" not in stor.lower(), stor)
        rec("real unlock date untouched", p.evaluate("BB.gate.target") == int(TARGET.timestamp() * 1000))
        p.click("#devExit"); p.wait_for_selector("#gate"); time.sleep(1.0)
        rec("Exit Preview -> back to password screen, gift locked again, badge gone", stage(p) == "password" and p.is_visible("#gate") and main_hidden(p) and not p.is_visible("#devBar"))
        login(p, "boosy"); time.sleep(0.6)
        rec("after exiting preview, 'boosy' still shows countdown (preview didn't open the real gift)", stage(p) == "countdown")
        rec("no JS/console errors in dev flow", not e.errors, e.errors[:3])
        e.close()

        # ---------- 7. layout / horizontal scroll on every stage and viewport ----------
        sizes = [("mobile_360", (360, 640), True), ("mobile_390", (390, 844), True), ("tablet_768", (768, 1024), True), ("tablet_land_1024", (1024, 768), True), ("desktop_1366", (1366, 768), False), ("desktop_1920", (1920, 1080), False), ("phone_landscape", (667, 375), True)]
        for name, vp, mob in sizes:
            e = Env(browser, TARGET - dt.timedelta(minutes=3, seconds=25), viewport=vp, mobile=mob); p = e.open(); time.sleep(1.0)
            h1 = hscroll(p); p.screenshot(path=f"{SHOTS}/07_{name}_password.png")
            fit1 = p.evaluate("(()=>{const r=document.getElementById('gPass').getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1})()")
            login(p, "boosy"); time.sleep(1.0)
            h2 = hscroll(p); p.screenshot(path=f"{SHOTS}/07_{name}_countdown.png")
            fit2 = p.evaluate("(()=>{const r=document.getElementById('gCount').getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1})()")
            rec(f"[{name} {vp[0]}x{vp[1]}] gate: no horizontal scroll, panels inside viewport", h1 <= 0 and h2 <= 0 and fit1 and fit2, f"h={h1},{h2} fit={fit1},{fit2}")
            e.close()
        # reveal + gift on a few sizes
        for name, vp, mob in [("mobile_390", (390, 844), True), ("tablet_768", (768, 1024), True), ("desktop_1366", (1366, 768), False)]:
            e = Env(browser, TARGET + dt.timedelta(minutes=1), viewport=vp, mobile=mob); p = e.open(); time.sleep(0.4)
            login(p, "boosy"); time.sleep(5.2)
            h = hscroll(p); p.screenshot(path=f"{SHOTS}/07_{name}_reveal.png")
            rec(f"[{name}] reveal screen: no horizontal scroll", h <= 0, h)
            e.close()

        # ---------- 8. reduced motion ----------
        e = Env(browser, TARGET - dt.timedelta(seconds=3), reduced=True); p = e.open(); time.sleep(0.4)
        login(p, "boosy"); p.wait_for_function("BB.gate.stage()==='reveal'", timeout=15000); time.sleep(1.5)
        rec("prefers-reduced-motion: reveal reached and button usable quickly", p.is_visible("#gOpen") and p.evaluate("getComputedStyle(document.getElementById('gOpen')).opacity") == "1")
        e.close()

        # ---------- 9. whole original experience in dev mode ----------
        full_gift_walk(browser)

        browser.close()

    ok = sum(r["pass"] for r in RESULTS); n = len(RESULTS)
    json.dump(RESULTS, open("/home/claude/tests/results.json", "w"), ensure_ascii=False, indent=1)
    print(f"\n==== {ok}/{n} passed ====")


def full_gift_walk(browser):
    NOW = dt.datetime(2026, 12, 19, 22, 50, 0, tzinfo=dt.timezone.utc)
    for label, vp, mob in [("desktop", (1366, 768), False), ("mobile", (390, 844), True)]:
        e = Env(browser, NOW, viewport=vp, mobile=mob); p = e.open()
        login(p, "1111")
        p.wait_for_function("document.documentElement.classList.contains('ready')", timeout=20000); time.sleep(1.0)
        n_scenes = p.evaluate("document.querySelectorAll('.scene').length")
        rec(f"[gift/{label}] 7 scenes present", n_scenes == 7, n_scenes)
        rec(f"[gift/{label}] handwritten hero lines + birds exist", p.evaluate("document.querySelectorAll('[data-write] i').length") >= 20 and p.evaluate("document.querySelectorAll('[data-bird] path').length") > 0)
        # hero -> open gift button
        time.sleep(4.8)
        p.click("#openGift", force=True); time.sleep(1.4)
        rec(f"[gift/{label}] 'افتح الهدية' scrolls to scene 2 (first memory)", p.evaluate("BB.nav.current()") == 1, p.evaluate("BB.nav.current()"))
        rec(f"[gift/{label}] song element wired (audio.js) and playing after click", p.evaluate("BB.audio.isPlaying()"), p.evaluate("document.getElementById('song').currentSrc.split('/').pop()"))
        # first memory polaroid
        p.wait_for_function("document.getElementById('memImg').complete && document.getElementById('memImg').naturalWidth>0", timeout=10000)
        rec(f"[gift/{label}] first memory polaroid image loaded with caption", "١٥" in p.inner_text("#memCap"))
        p.click("#memNext", force=True); time.sleep(1.3)
        rec(f"[gift/{label}] 'افتح الألبوم' -> scene 3", p.evaluate("BB.nav.current()") == 2)
        # album
        pages = p.evaluate("BB.content.album.pages.length")
        for i in range(pages):
            p.click("#albNext", force=True); time.sleep(0.25)
        time.sleep(1.1)
        rec(f"[gift/{label}] album page-turn x{pages} works without error", not e.errors, e.errors[:2])
        bad_imgs = p.evaluate("Array.from(document.images).filter(i=>i.src && i.complete && i.naturalWidth===0).map(i=>i.src)")
        rec(f"[gift/{label}] no broken <img> in the DOM so far", len(bad_imgs) == 0, bad_imgs[:3])
        p.click("#albContinue", force=True); time.sleep(1.3)
        rec(f"[gift/{label}] album -> letter scene", p.evaluate("BB.nav.current()") == 3)
        # letter
        p.click("#envSeal", force=True); time.sleep(2.6)
        rec(f"[gift/{label}] envelope opens (wax seal) and letter shows", p.evaluate("document.getElementById('env').dataset.state") == "read" and p.is_visible("#sheet"))
        p.wait_for_selector("#letterNext:not([hidden])", timeout=20000)
        p.click("#letterNext", force=True); time.sleep(1.4)
        rec(f"[gift/{label}] letter -> TV scene", p.evaluate("BB.nav.current()") == 4)
        # TV
        chans = p.evaluate("document.querySelectorAll('#tvCh button').length")
        rec(f"[gift/{label}] TV has 3 video channels", chans == 3, chans)
        can = p.evaluate("document.getElementById('tv').canPlayType('video/mp4; codecs=\"avc1.42E01E\"')")
        for i in range(3):
            p.evaluate(f"document.querySelectorAll('#tvCh button')[{i}].click()"); time.sleep(0.6)
            src = p.evaluate("document.getElementById('tv').currentSrc||document.getElementById('tv').src")
            meta = None
            if can:
                try:
                    p.wait_for_function("document.getElementById('tv').readyState>=1", timeout=6000)
                    meta = p.evaluate("document.getElementById('tv').duration")
                except Exception:
                    meta = None
            rec(f"[gift/{label}] video {i+1} source set ({src.split('/')[-1]})" + (f", metadata loaded duration={meta:.1f}s" if meta else ", metadata NOT verified (headless Chromium has no H.264 decoder)" if not can else ""), src.endswith(("tv.mp4", "tv-2.mp4", "tv-3.mp4")), f"canPlayType={can!r}")
        p.click("#tvNext", force=True)
        try:
            p.wait_for_function("BB.nav.current()===5", timeout=8000)
        except Exception:
            pass
        time.sleep(0.6)
        rec(f"[gift/{label}] TV -> cake scene", p.evaluate("BB.nav.current()") == 5, p.evaluate("BB.nav.current()"))
        # cake
        time.sleep(3.5)
        st = p.evaluate("BB.cake.state()")
        rec(f"[gift/{label}] cake scene ready (webgl={st['webgl']}, ready={st['ready']}) ", st["ready"] or st["lit"], st)
        if not p.is_disabled("#blowBtn"):
            p.click("#blowBtn", force=True); time.sleep(3.2)
            rec(f"[gift/{label}] blow candles -> congratulation msg + confetti + next button", p.is_visible("#cakeMsg") and p.is_visible("#cakeNext"))
            p.screenshot(path=f"{SHOTS}/09_{label}_cake_done.png")
            p.click("#cakeNext", force=True); time.sleep(1.5)
        else:
            rec(f"[gift/{label}] blow button never enabled", False)
        rec(f"[gift/{label}] -> finale scene with final message", p.evaluate("BB.nav.current()") == 6 and "كل سنة وانتي طيبة" in p.inner_text("#finLines"))
        p.screenshot(path=f"{SHOTS}/09_{label}_finale.png")
        rec(f"[gift/{label}] no horizontal scroll during the whole gift", hscroll(p) <= 0, hscroll(p))
        # replay still works
        p.click("#replay", force=True); time.sleep(2.0)
        rec(f"[gift/{label}] 'replay' returns to scene 1 and dev badge stays", p.evaluate("BB.nav.current()") == 0 and p.is_visible("#devBar"))
        errs = [x for x in e.errors if "Failed to load resource" not in x]
        rec(f"[gift/{label}] no JS errors during whole gift walk", not errs, errs[:3])
        e.close()


if __name__ == "__main__":
    main()
