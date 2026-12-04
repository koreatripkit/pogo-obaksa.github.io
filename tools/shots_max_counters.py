#!/usr/bin/env python3
"""PR 증빙 스크린샷 — 로컬 서버에서 맥스배틀 카운터/인원 계산/일반 레이드 회귀를 찍는다."""
import os
import sys
from playwright.sync_api import sync_playwright

SERVER = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8123'
OUT = '/workspace/downloads'

SHOTS = [
    # (파일명, 너비, 보스, 스크롤 대상, 여백, 배율)
    ('max-counter-gmax-inteleon-390.png', 390, 'gmax-inteleon', '#boss-counters', 110, 2),
    ('max-guide-gmax-inteleon-390.png', 390, 'gmax-inteleon', '#max-guide', 60, 2),
    ('max-calc-gmax-inteleon-390.png', 390, 'gmax-inteleon', '#raid-count', 60, 2),
    ('max-counter-gmax-inteleon-1280.png', 1280, 'gmax-inteleon', '#boss-counters', 170, 1),
    ('max-calc-gmax-inteleon-1280.png', 1280, 'gmax-inteleon', '#raid-count', 120, 1),
    ('max-counter-cryogonal-390.png', 390, 'cryogonal', '#boss-counters', 110, 2),
    ('max-counter-dmax-eevee-390.png', 390, 'dmax-eevee', '#boss-counters', 110, 2),
    ('regression-mega-slowbro-1280.png', 1280, 'mega-slowbro', '#boss-counters', 170, 1),
    ('regression-shadow-dialga-390.png', 390, 'shadow-dialga', '#boss-counters', 110, 2),
    ('regression-regidrago-1280.png', 1280, 'regidrago', '#boss-counters', 170, 1),
]


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, width, boss, sel, offset, scale in SHOTS:
            pg = b.new_page(viewport={'width': width, 'height': 900 if width < 500 else 950},
                            device_scale_factor=scale)
            pg.goto(f'{SERVER}/?tab=counter&boss={boss}', wait_until='networkidle')
            pg.wait_for_timeout(400)
            pg.evaluate("(a) => { const el=document.querySelector(a[0]);"
                        " window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - a[1]); }",
                        [sel, offset])
            pg.wait_for_timeout(1300)
            pg.screenshot(path=os.path.join(OUT, name))
            print('saved', name)
            pg.close()
        b.close()


if __name__ == '__main__':
    main()
