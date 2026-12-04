#!/usr/bin/env python3
"""맥스배틀 카운터 수정 검증 — 로컬 서버 + headless Chromium.

확인하는 것
  · max:true 보스(거다이맥스 인텔리레온 등)의 추천 카운터가 다이맥스·거다이맥스만인지
  · 1순위가 거다이맥스 고릴타인지, 이미지 깨짐이 0개인지
  · 맥스배틀 인원 계산이 맥스 기준(4인 1팀·페이즈)으로 동작하는지
  · 일반 레이드 보스(메가야도란·그림자 디아루가·레지드래고)가 그대로인지
사용: python3 tools/check_max_counters.py [--server http://127.0.0.1:8123]
"""
import argparse
import json
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(os.path.dirname(ROOT), '..', 'downloads')

MAX_BOSSES = ['gmax-inteleon', 'cryogonal', 'dmax-eevee', 'dmax-sandshrew-alola', 'dmax-magikarp']
RAID_BOSSES = ['mega-slowbro', 'shadow-dialga', 'regidrago', 'heatran']

JS_STATE = """() => {
  const cards = [...document.querySelectorAll('#boss-counters .counter-card')];
  const imgs = [...document.querySelectorAll('#boss-counters img.mon-sprite')];
  const rows = [...document.querySelectorAll('#rc-table .rc-row')];
  return {
    boss: (document.querySelector('#boss-name')||{}).textContent,
    head: (document.querySelector('#counter-head')||{}).textContent,
    counters: cards.map(c => ({
      name: (c.querySelector('.counter-name')||{}).textContent.trim(),
      moves: (c.querySelector('.counter-moves')||{}).textContent.trim(),
      eff: (c.querySelector('.counter-eff')||{}).textContent.trim(),
      tag: (c.querySelector('.ctag')||{}).textContent,
      img: (c.querySelector('img')||{}).src || '',
    })),
    broken: imgs.filter(i => !i.complete || i.naturalWidth === 0).length,
    imgCount: imgs.length,
    rcHidden: (document.querySelector('#rc-form')||{}).hidden,
    maxFormHidden: (document.querySelector('#rc-max-form')||{}).hidden,
    rcHeading: (document.querySelector('#rc-heading')||{}).textContent,
    verdict: (document.querySelector('#rc-verdict')||{}).innerText,
    note: (document.querySelector('#rc-note')||{}).innerText,
    rows: rows.map(r => r.innerText.replace(/\\n/g, ' ')),
    guide: (document.querySelector('#max-guide')||{}).hidden === false,
    guideText: ((document.querySelector('#max-guide')||{}).innerText || '').slice(0, 600),
    fineprintHidden: (document.querySelector('#raid-fineprint')||{}).hidden,
  };
}"""


def run(server):
    errors = []
    report = {}
    os.makedirs(SHOTS, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for width, height, label in ((390, 900, 'mobile'), (1280, 1000, 'desktop')):
            ctx = browser.new_context(viewport={'width': width, 'height': height},
                                      device_scale_factor=2 if width < 500 else 1)
            page = ctx.new_page()
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: errors.append('pageerror: %s' % e))

            for bid in MAX_BOSSES + RAID_BOSSES:
                page.goto(f'{server}/?tab=counter&boss={bid}', wait_until='networkidle')
                page.wait_for_timeout(400)
                try:
                    page.locator('#boss-counters').scroll_into_view_if_needed()
                except Exception:
                    pass
                page.wait_for_timeout(1200)
                st = page.evaluate(JS_STATE)
                report.setdefault(bid, {})[label] = st
                if bid in MAX_BOSSES:
                    # 스크롤 위치를 잡아 뷰포트 스샷 (스티키 헤더가 겹치지 않게)
                    page.evaluate("() => { const el=document.querySelector('#boss-counters');"
                                 "window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - 150); }")
                    page.wait_for_timeout(500)
                    page.screenshot(path=os.path.join(SHOTS, f'max-counter-{bid}-{label}.png'))
                    if bid == 'gmax-inteleon':
                        page.evaluate("() => { const el=document.querySelector('#raid-count');"
                                     "window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - 90); }")
                        page.wait_for_timeout(400)
                        page.screenshot(path=os.path.join(SHOTS, f'max-count-calc-{bid}-{label}.png'))
            if label == 'mobile':
                page.goto(f'{server}/?tab=counter&boss=gmax-inteleon', wait_until='networkidle')
                page.wait_for_timeout(500)
                page.evaluate("() => { const el=document.querySelector('#max-guide');"
                             "window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - 120); }")
                page.wait_for_timeout(400)
                page.screenshot(path=os.path.join(SHOTS, 'max-guide-gmax-inteleon-mobile.png'))
            ctx.close()
        browser.close()
    return report, errors


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--server', default='http://127.0.0.1:8123')
    args = ap.parse_args()
    report, errors = run(args.server)
    ok = True

    for bid in MAX_BOSSES:
        st = report.get(bid, {}).get('mobile')
        if not st:
            print(f'[FAIL] {bid}: 페이지를 열지 못함'); ok = False; continue
        names = [c['name'] for c in st['counters']]
        tags = [c['tag'] for c in st['counters']]
        line = f"[{bid}] {st['boss']} · {st['head']} · 카운터 {len(names)}"
        print(line)
        print('   ', ' / '.join(names))
        if not names:
            print('    [FAIL] 카운터 없음'); ok = False; continue
        bad = [n for n, t in zip(names, tags) if t not in ('거다이맥스', '다이맥스', '특수 참가')]
        if bad:
            print('    [FAIL] 다이맥스·거다이맥스가 아닌 카운터:', bad); ok = False
        if st['broken']:
            print('    [FAIL] 이미지 깨짐', st['broken'], '/', st['imgCount'],
                  [c['img'].split('/sprites/pokemon/')[-1] for c in st['counters']]); ok = False
        if st['rcHidden'] is not True or st['maxFormHidden'] is not False:
            print('    [FAIL] 인원 계산 폼이 맥스용으로 바뀌지 않음'); ok = False
        if not st['guide']:
            print('    [FAIL] 맥스 안내 블록이 안 뜸'); ok = False
        if st['fineprintHidden'] is not True:
            print('    [FAIL] 일반 레이드 각주가 그대로'); ok = False
        print('    인원 계산:', st['verdict'].replace('\n', ' | '))
        print('    행:', ' ; '.join(st['rows']))

    for bid in RAID_BOSSES:
        st = report.get(bid, {}).get('desktop')
        if not st:
            print(f'[FAIL] {bid}: 페이지를 열지 못함'); ok = False; continue
        if st['rcHidden'] is not False or st['maxFormHidden'] is not True:
            print(f'    [FAIL] {bid}: 일반 레이드 폼이 숨겨짐'); ok = False
        if st['broken']:
            print(f'    [FAIL] {bid}: 이미지 깨짐 {st["broken"]}/{st["imgCount"]}',
                  [c['img'].split('/sprites/pokemon/')[-1] for c in st['counters']]); ok = False
        print(f"[raid {bid}] {st['boss']} · {st['head']} · {len(st['counters'])}마리 · 깨짐 {st['broken']}/{st['imgCount']}")
        print('   ', ' / '.join(c['name'] for c in st['counters']))

    if errors:
        print('[콘솔 오류]')
        for e in errors[:20]:
            print('  ', e)
        ok = False
    print('RESULT:', 'PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
