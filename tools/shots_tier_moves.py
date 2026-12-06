#!/usr/bin/env python3
"""qa/tier-moves 스크린샷 — 레이드 딜러(PvE) 티어 · 추천 졸업스킬.

로컬 HTTP 서버를 띄우고 Playwright Chromium 으로 모바일(390×844)·데스크톱(1280×1000)을 찍는다.
콘솔 오류·페이지 예외가 있으면 목록을 출력하고 종료 코드 1.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'qa', 'tier-moves')
PORT = 8127


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=ROOT)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def run():
    os.makedirs(OUT, exist_ok=True)
    httpd = serve()
    errors = []
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for label, width, height, scale in (('390', 390, 844, 2), ('1280', 1280, 1000, 1)):
            page = browser.new_page(viewport={'width': width, 'height': height},
                                    device_scale_factor=scale)
            page.on('console', lambda m, lab=label: errors.append('[%s console:%s] %s' % (lab, m.type, m.text))
                    if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e, lab=label: errors.append('[%s pageerror] %s' % (lab, e)))
            page.goto('http://127.0.0.1:%d/?tab=tier' % PORT, wait_until='load')
            page.wait_for_timeout(1200)

            # 탭 첫 화면 (PvE 기본)
            page.evaluate("() => window.scrollTo(0, 0)")
            page.wait_for_timeout(400)
            path = os.path.join(OUT, 'tier-top-%s.png' % label)
            page.screenshot(path=path)
            results.append(path)

            # PvE 전체 보기
            page.evaluate("() => { const el = document.querySelector('#pve-panel');"
                          " const h = (document.querySelector('.site-header') || {}).offsetHeight || 0;"
                          " window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - h - 14); }")
            page.wait_for_timeout(600)
            path = os.path.join(OUT, 'pve-overview-%s.png' % label)
            page.screenshot(path=path)
            results.append(path)

            # 타입 필터 — 불꽃
            page.click('#pve-types [data-pve-type="fire"]')
            page.wait_for_timeout(700)
            page.evaluate("() => { const el = document.querySelector('#pve-panel');"
                          " const h = (document.querySelector('.site-header') || {}).offsetHeight || 0;"
                          " window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - h - 14); }")
            page.wait_for_timeout(400)
            path = os.path.join(OUT, 'pve-fire-%s.png' % label)
            page.screenshot(path=path)
            results.append(path)

            # 도감 상세 — 티어 1위 카드 눌러 열기
            page.click('#pve-list .pve-row')
            page.wait_for_timeout(900)
            path = os.path.join(OUT, 'dex-grad-%s.png' % label)
            page.screenshot(path=path)
            results.append(path)
            page.evaluate("() => { const b = document.querySelector('#dex-close'); if (b) b.click(); }")
            page.wait_for_timeout(400)

            # PvP 전환
            page.click('#tier-kind [data-tier-kind="pvp"]')
            page.wait_for_timeout(700)
            page.evaluate("() => { const el = document.querySelector('#tier-pvp');"
                          " window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - 70); }")
            page.wait_for_timeout(400)
            path = os.path.join(OUT, 'tier-pvp-%s.png' % label)
            page.screenshot(path=path)
            results.append(path)

            # PvP 추천까지 있는 도감 상세 (멜메탈) — 도감 탭에서 검색해 연다
            page.click('#tabbtn-pokedex')
            page.wait_for_timeout(400)
            page.fill('#dex-q', '멜메탈')
            page.wait_for_timeout(700)
            page.click('#dex-grid .dex-card')
            page.wait_for_timeout(900)
            path = os.path.join(OUT, 'dex-grad-pvp-%s.png' % label)
            page.screenshot(path=path)
            results.append(path)
            page.evaluate("() => { const b = document.querySelector('#dex-close'); if (b) b.click(); }")
            page.wait_for_timeout(300)

            # 배지·문구 확인용 텍스트
            txt = page.evaluate("() => document.querySelector('#tab-tier').innerText.slice(0, 400)")
            print('[%s] 탭 텍스트: %s' % (label, txt.replace('\n', ' | ')[:260]))
            page.close()
        browser.close()
    httpd.shutdown()

    print(json.dumps({'shots': results, 'errors': errors}, ensure_ascii=False, indent=1))
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(run())
