#!/usr/bin/env python3
"""End-to-end verification and desktop/mobile screenshots for Tomo (Everyday English)."""

from __future__ import annotations

import functools
import http.server
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
SHOTS = ROOT / "tmp" / "shots"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        pass


def start_server() -> tuple[http.server.ThreadingHTTPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(DOCS))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def regen_icons(browser) -> None:
    svg_text = (DOCS / "icon.svg").read_text(encoding="utf-8")
    for size in (192, 512):
        pg = browser.new_page(viewport={"width": size, "height": size}, device_scale_factor=1)
        pg.set_content(
            f"<html><body style='margin:0;padding:0;background:transparent;overflow:hidden'>"
            f"<div style='width:{size}px;height:{size}px'>{svg_text}</div></body></html>"
        )
        pg.screenshot(path=str(DOCS / f"icon-{size}.png"), omit_background=True)
        pg.close()


def assert_no_overflow(page, label: str) -> None:
    info = page.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
    if info["sw"] > info["iw"] + 1:
        raise AssertionError(f"Horizontal overflow at {label}: {info}")


def assert_images_loaded(page, label: str) -> None:
    broken = page.evaluate(
        "() => Array.from(document.querySelectorAll('img')).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)"
    )
    if broken:
        raise AssertionError(f"Broken images at {label}: {broken}")


def main() -> int:
    res = subprocess.run([sys.executable, str(ROOT / "scripts" / "build_site.py")], check=False)
    if res.returncode != 0:
        return res.returncode

    SHOTS.mkdir(parents=True, exist_ok=True)
    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}/"
    console_errors: list[str] = []
    bad_requests: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            regen_icons(browser)

            # ===== DESKTOP 1280x800 =====
            d_ctx = browser.new_context(viewport={"width": 1280, "height": 800})
            page = d_ctx.new_page()
            page.on("console", lambda m: console_errors.append(f"desktop:{m.text}") if m.type == "error" else None)
            page.on("pageerror", lambda e: console_errors.append(f"desktop:pageerror:{e}"))
            page.on(
                "response",
                lambda r: bad_requests.append(f"desktop:{r.status}:{r.url}")
                if r.status >= 400 and base_url in r.url
                else None,
            )

            # 1. Từ vựng -> verify exact 3 nav tabs + 4 core unit tabs (single clean row)
            page.goto(base_url, wait_until="load")
            page.wait_for_selector(".ak-stage")
            nav_count = page.locator(".ng-nav .ng-ntab").count()
            assert nav_count == 3, f"Expected 3 nav tabs, got {nav_count}"
            unit_tabs = page.locator(".rt-tabs .rt-tab").count()
            assert unit_tabs == 6, f"Expected 6 starter unit tabs, got {unit_tabs}"
            page.click("[data-v-flip]")
            page.wait_for_selector(".ak-ans")
            page.wait_for_timeout(320)
            assert_no_overflow(page, "desktop-vocab")
            assert_images_loaded(page, "desktop-vocab")
            page.screenshot(path=str(SHOTS / "desktop-01-vocab.png"))
            page.click('[data-v-grade="1"]')
            page.locator('.rt-head [data-toggle-set-done="t01"]').click()

            # 2. Collocation + Điền từ
            page.click('[data-voc-kind="colloc"]')
            page.click('[data-voc-pane="quiz"]')
            page.wait_for_selector(".rt-qz")
            page.wait_for_timeout(280)
            assert_no_overflow(page, "desktop-colloc")
            page.screenshot(path=str(SHOTS / "desktop-02-colloc.png"))

            # 3. Ôn tổng hợp
            page.click('[data-voc-kind="mix"]')
            page.wait_for_selector(".rt-plan")
            page.wait_for_timeout(280)
            assert_no_overflow(page, "desktop-mix")
            page.screenshot(path=str(SHOTS / "desktop-03-mix.png"))

            # 4. Luyện nghe (4 episodes in Đợt 1, Vietnamese hidden by default, cover + avatars loaded)
            page.locator('.ng-nav [data-tab="listen"]').click()
            page.wait_for_selector("#ng-box")
            page.wait_for_timeout(350)
            card_count = page.locator(".ld-cards .ng-card").count()
            assert card_count == 3, f"Expected 3 episode cards per round, got {card_count}"
            vi_count_default = page.locator(".ng-vi").count()
            assert vi_count_default == 0, f"Expected Vietnamese translation OFF by default, got {vi_count_default}"
            assert_no_overflow(page, "desktop-listen")
            assert_images_loaded(page, "desktop-listen")
            page.screenshot(path=str(SHOTS / "desktop-04-listen.png"))
            page.screenshot(path=str(SHOTS / "desktop-04-listen-full.png"), full_page=True)

            # Cycle word chip & toggle Dịch (no Nghe hiểu quiz tab!)
            assert page.locator('[data-d-pane="quiz"]').count() == 0, "Expected Nghe hiểu tab removed"
            page.locator(".ng-w").first.click()
            page.wait_for_timeout(150)
            page.click('[data-d-vi="1"]')
            assert page.locator(".ng-vi").count() > 0, "Expected Vietnamese translation after clicking Dịch"

            # 5. Luyện nói (Messenger Chat UI: 6 threads, 4 open pairs, Che câu mình & Tập phản xạ 4s!)
            page.locator('.ng-nav [data-tab="speak"]').click()
            page.wait_for_selector(".ms-shell")
            page.wait_for_timeout(320)
            assert page.locator(".ms-thread").count() == 6, "Expected 6 Messenger threads"
            assert page.locator(".ms-pair").count() == 4, "Expected 4 open chat pairs"
            assert page.locator(".ms-bub.is-masked").count() == 0, "Expected replies visible by default"
            assert_no_overflow(page, "desktop-speak")
            assert_images_loaded(page, "desktop-speak")
            page.screenshot(path=str(SHOTS / "desktop-05-speak.png"))
            page.click("[data-sp-mask]")
            page.wait_for_timeout(180)
            assert page.locator(".ms-bub.is-masked").count() == 4, "Expected all 4 outgoing bubbles masked"
            page.locator(".ms-bub.is-out").first.click()
            page.wait_for_timeout(180)
            assert page.locator(".ms-bub.is-masked").count() == 3, "Expected 1st outgoing bubble unmasked on tap"
            page.screenshot(path=str(SHOTS / "desktop-05b-speak-masked.png"))
            page.click("[data-sp-mask]")
            page.click('[data-ms-shadow="start"]')
            page.wait_for_selector("#ms-sh-lbl")
            page.wait_for_timeout(200)
            page.screenshot(path=str(SHOTS / "desktop-05c-speak-shadow.png"))
            page.click('[data-ms-shadow="stop"]')

            # 6. Dark mode on Listening
            page.locator('.ng-nav [data-tab="listen"]').click()
            page.click('[data-d-vi="1"]')
            page.click("[data-toggle-theme]")
            page.wait_for_selector('html[data-theme="dark"]')
            page.wait_for_timeout(300)
            page.screenshot(path=str(SHOTS / "desktop-06-dark.png"))
            d_ctx.close()

            # ===== MOBILE 390x844 =====
            m_ctx = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                has_touch=True,
                is_mobile=True,
            )
            mpage = m_ctx.new_page()
            mpage.on("console", lambda m: console_errors.append(f"mobile:{m.text}") if m.type == "error" else None)
            mpage.on("pageerror", lambda e: console_errors.append(f"mobile:pageerror:{e}"))
            mpage.on(
                "response",
                lambda r: bad_requests.append(f"mobile:{r.status}:{r.url}")
                if r.status >= 400 and base_url in r.url
                else None,
            )

            mpage.goto(base_url, wait_until="load")
            mpage.wait_for_selector(".bottom-nav")
            mpage.wait_for_selector(".ak-stage")
            assert mpage.locator(".bottom-nav .bnav-btn").count() == 3, "Expected 3 mobile bottom tabs"
            mpage.click("[data-v-flip]")
            mpage.wait_for_selector(".ak-ans")
            mpage.wait_for_timeout(300)
            assert_no_overflow(mpage, "mobile-vocab")
            assert_images_loaded(mpage, "mobile-vocab")
            mpage.screenshot(path=str(SHOTS / "mobile-01-vocab.png"))

            mpage.locator('.bottom-nav [data-tab="listen"]').click()
            mpage.wait_for_selector("#ng-box")
            mpage.wait_for_timeout(350)
            assert_no_overflow(mpage, "mobile-listen")
            assert_images_loaded(mpage, "mobile-listen")
            mpage.screenshot(path=str(SHOTS / "mobile-02-listen.png"))

            mpage.locator('.bottom-nav [data-tab="speak"]').click()
            mpage.wait_for_selector(".ms-shell")
            mpage.wait_for_timeout(300)
            assert mpage.locator(".ms-pair").count() == 4, "Expected 4 mobile chat pairs"
            assert_no_overflow(mpage, "mobile-speak")
            assert_images_loaded(mpage, "mobile-speak")
            mpage.screenshot(path=str(SHOTS / "mobile-03-speak.png"))

            m_ctx.close()
            browser.close()
    finally:
        httpd.shutdown()

    if console_errors or bad_requests:
        print("ERRORS FOUND:", file=sys.stderr)
        for e in console_errors + bad_requests:
            print("  -", e, file=sys.stderr)
        return 1

    print(f"ALL CHECKS PASSED! Screenshots saved to {SHOTS}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
