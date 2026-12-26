#!/usr/bin/env python3
"""End-to-end verification and desktop/mobile screenshots for Obsidian-style Front Desk English."""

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


def start_server() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(DOCS))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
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

            # 1. Từ vựng -> Từ cốt lõi (flip, grade, check off-tick)
            page.goto(base_url, wait_until="networkidle")
            page.wait_for_selector(".ak-stage")
            page.click("[data-v-flip]")
            page.wait_for_selector(".ak-ans")
            assert_no_overflow(page, "desktop-vocab")
            page.screenshot(path=str(SHOTS / "desktop-01-vocab.png"))
            page.click('[data-v-grade="1"]')
            page.locator('.rt-head [data-toggle-set-done="u01"]').click()

            # 2. Collocation + Điền từ trong khung phải
            page.click('[data-voc-kind="colloc"]')
            page.click('[data-voc-pane="quiz"]')
            page.wait_for_selector(".rt-qz")
            assert_no_overflow(page, "desktop-colloc")
            page.screenshot(path=str(SHOTS / "desktop-02-colloc.png"))

            # 3. Ôn tổng hợp (14-day chart + 3-tier bar)
            page.click('[data-voc-kind="mix"]')
            page.wait_for_selector(".rt-plan")
            assert_no_overflow(page, "desktop-mix")
            page.screenshot(path=str(SHOTS / "desktop-03-mix.png"))

            # 4. Luyện nghe (Apple Podcasts layout)
            page.locator('.ng-nav [data-tab="listen"]').click()
            page.wait_for_selector("#ng-box")
            assert_no_overflow(page, "desktop-listen")
            page.screenshot(path=str(SHOTS / "desktop-04-listen.png"))
            page.click('[data-d-pane="quiz"]')
            page.click('[data-d-quiz="0"][data-d-opt="1"]')
            page.wait_for_selector(".ng-qex")

            # 5. Luyện nói
            page.locator('.ng-nav [data-tab="speak"]').click()
            page.wait_for_selector(".sp-guest")
            page.click("[data-sp-reveal]")
            page.wait_for_selector(".sp-compare")
            assert_no_overflow(page, "desktop-speak")
            page.screenshot(path=str(SHOTS / "desktop-05-speak.png"))

            # 6. Tra nhanh + NATO
            page.locator('.ng-nav [data-tab="lookup"]').click()
            page.fill("#lookup-search", "cọc")
            page.wait_for_selector(".rt-w")
            assert_no_overflow(page, "desktop-lookup")
            page.screenshot(path=str(SHOTS / "desktop-06-lookup.png"))

            # 7. Dark mode on Vocab
            page.locator('.ng-nav [data-tab="vocab"]').click()
            page.click('[data-voc-kind="word"]')
            page.click("[data-toggle-theme]")
            page.wait_for_selector('html[data-theme="dark"]')
            page.screenshot(path=str(SHOTS / "desktop-07-dark.png"))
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

            mpage.goto(base_url, wait_until="networkidle")
            mpage.wait_for_selector(".bottom-nav")
            mpage.click("[data-v-flip]")
            mpage.wait_for_selector(".ak-ans")
            assert_no_overflow(mpage, "mobile-vocab")
            mpage.screenshot(path=str(SHOTS / "mobile-01-vocab.png"))

            mpage.locator('.bottom-nav [data-tab="listen"]').click()
            mpage.wait_for_selector("#ng-box")
            assert_no_overflow(mpage, "mobile-listen")
            mpage.screenshot(path=str(SHOTS / "mobile-02-listen.png"))

            mpage.locator('.bottom-nav [data-tab="speak"]').click()
            mpage.wait_for_selector(".sp-guest")
            mpage.click("[data-sp-reveal]")
            mpage.wait_for_selector(".sp-compare")
            assert_no_overflow(mpage, "mobile-speak")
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
