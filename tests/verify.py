#!/usr/bin/env python3
"""End-to-end verification, icon generation, and desktop/mobile screenshots."""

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


def generate_png_icons(browser) -> None:
    svg_text = (DOCS / "icon.svg").read_text(encoding="utf-8")
    for size in (192, 512):
        page = browser.new_page(viewport={"width": size, "height": size}, device_scale_factor=1)
        page.set_content(
            f"<html><body style='margin:0;padding:0;background:transparent;overflow:hidden'>"
            f"<div style='width:{size}px;height:{size}px'>{svg_text}</div></body></html>"
        )
        page.screenshot(path=str(DOCS / f"icon-{size}.png"), omit_background=True)
        page.close()


def assert_no_overflow(page, label: str) -> None:
    info = page.evaluate(
        "() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})"
    )
    if info["sw"] > info["iw"] + 1:
        raise AssertionError(f"Horizontal overflow at {label}: scrollWidth={info['sw']} > innerWidth={info['iw']}")


def main() -> int:
    # 1. Build & validate content.json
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
            generate_png_icons(browser)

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

            page.goto(base_url, wait_until="networkidle")
            page.wait_for_selector(".hero-shift")
            assert_no_overflow(page, "desktop-today")
            page.screenshot(path=str(SHOTS / "desktop-01-today.png"))

            # Shifts roadmap
            page.locator('.sidebar [data-nav="shifts"]').click()
            page.wait_for_selector(".shift-grid")
            assert_no_overflow(page, "desktop-shifts")
            page.screenshot(path=str(SHOTS / "desktop-02-shifts.png"))

            # Unit 01 - Step 1 Vocab (flip + grade + type mode)
            page.locator('.main [data-open-unit="u01"][data-open-step="vocab"]').first.click()
            page.wait_for_selector(".flashcard-stage")
            page.click("[data-vocab-flip]")
            page.wait_for_selector(".fc-answer")
            assert_no_overflow(page, "desktop-vocab")
            page.screenshot(path=str(SHOTS / "desktop-03-vocab.png"))
            page.click('[data-vocab-grade="1"]')

            # Verify type mode
            page.click('[data-vocab-mode="type"]')
            page.wait_for_selector("#vocab-type-input")
            page.fill("#vocab-type-input", "availability")
            page.click('#vocab-type-form button[type="submit"]')
            page.wait_for_selector(".pill-ok")

            # Step 2 Collocation (cloze quiz)
            page.click('[data-unit-step="colloc"]')
            page.click('[data-colloc-mode="quiz"]')
            page.wait_for_selector(".cloze-sentence")
            page.click('[data-colloc-pick="make"]')
            page.wait_for_selector(".fc-trap")
            assert_no_overflow(page, "desktop-colloc-quiz")
            page.screenshot(path=str(SHOTS / "desktop-04-colloc.png"))

            # Step 3 Listening (synced transcript + quiz)
            page.click('[data-unit-step="listen"]')
            page.wait_for_selector("#d-transcript")
            page.click('[data-d-quiz="0"][data-d-opt="1"]')
            page.wait_for_selector(".quiz-explain")
            assert_no_overflow(page, "desktop-listen")
            page.screenshot(path=str(SHOTS / "desktop-05-listen.png"))

            # Step 4 Roleplay
            page.click('[data-unit-step="roleplay"]')
            page.wait_for_selector(".guest-box")
            page.click('[data-role-pick="0"]')
            page.wait_for_selector(".compare-grid")
            assert_no_overflow(page, "desktop-roleplay")
            page.screenshot(path=str(SHOTS / "desktop-06-roleplay.png"))

            # Review: add custom word + check backup export/import
            page.locator('.sidebar [data-nav="review"]').click()
            page.click('[data-review-sub="custom"]')
            page.fill('#custom-word-form input[name="w"]', "bell desk")
            page.fill('#custom-word-form input[name="vi"]', "quầy hành lý")
            page.click('#custom-word-form button[type="submit"]')
            page.wait_for_selector("text=bell desk")

            # Backup code round-trip
            page.locator(".sidebar [data-open-settings]").click()
            code = page.input_value("#backup-code-box")
            assert code.startswith("FD1:"), f"Invalid backup code: {code[:20]}"
            page.locator(".modal-sheet [data-close-modal]").click()

            # Lookup + NATO
            page.locator('.sidebar [data-nav="lookup"]').click()
            page.fill("#lookup-search", "cọc")
            page.wait_for_selector(".ref-row")
            page.click('[data-lookup-sub="nato"]')
            page.fill("#speller-input", "SCHMIDT")
            page.wait_for_selector(".speller-chip")
            assert_no_overflow(page, "desktop-nato")
            page.screenshot(path=str(SHOTS / "desktop-07-nato.png"))

            # Dark mode screenshot on Today
            page.locator('.sidebar [data-nav="today"]').click()
            page.locator(".sidebar [data-toggle-theme]").click()
            page.wait_for_selector('html[data-theme="dark"]')
            page.screenshot(path=str(SHOTS / "desktop-08-dark.png"))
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
            assert_no_overflow(mpage, "mobile-today")
            mpage.screenshot(path=str(SHOTS / "mobile-01-today.png"))

            mpage.locator('.main [data-open-unit="u01"][data-open-step="vocab"]').first.click()
            mpage.click("[data-vocab-flip]")
            mpage.wait_for_selector(".fc-answer")
            assert_no_overflow(mpage, "mobile-vocab")
            mpage.screenshot(path=str(SHOTS / "mobile-02-vocab.png"))

            mpage.click('[data-unit-step="colloc"]')
            mpage.click('[data-colloc-mode="quiz"]')
            mpage.wait_for_selector(".cloze-sentence")
            assert_no_overflow(mpage, "mobile-colloc")
            mpage.screenshot(path=str(SHOTS / "mobile-03-colloc.png"))

            mpage.click('[data-unit-step="listen"]')
            mpage.wait_for_selector("#d-transcript")
            assert_no_overflow(mpage, "mobile-listen")
            mpage.screenshot(path=str(SHOTS / "mobile-04-listen.png"))

            mpage.click('[data-unit-step="roleplay"]')
            mpage.wait_for_selector(".guest-box")
            mpage.click('[data-role-pick="0"]')
            mpage.wait_for_selector(".compare-grid")
            assert_no_overflow(mpage, "mobile-roleplay")
            mpage.screenshot(path=str(SHOTS / "mobile-05-roleplay.png"))

            mpage.click('.bottom-nav [data-nav="lookup"]')
            mpage.click('[data-lookup-sub="nato"]')
            mpage.fill("#speller-input", "HT4918")
            assert_no_overflow(mpage, "mobile-nato")
            mpage.screenshot(path=str(SHOTS / "mobile-06-nato.png"))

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
