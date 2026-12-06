#!/usr/bin/env python3
"""data/sprites.js 보강 — 이름 → 도감번호 표.

배틀리그(pvp-tier.js)·레이드 카운터(raid-counters.js)·레이드 타입별 추천(raids.js COUNTERS)에
나오는 한글 이름이 모두 스프라이트를 찾을 수 있도록 빠진 이름만 채운다.
이미 있는 값은 그대로 두므로 지역 폼·메가 폼 번호는 손대지 않는다.

사용법
  python3 tools/build_sprites.py           # 빠진 이름만 채워 저장
  python3 tools/build_sprites.py --check   # 빠진 이름만 보고
"""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jsdata import read_literal  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()

    dex = read_literal(open(os.path.join(ROOT, 'data', 'pokedex.js'), encoding='utf-8').read(), 'HUB_POKEDEX')
    by_name = {p['n']: p['id'] for p in dex}
    sprite = read_literal(open(os.path.join(ROOT, 'data', 'sprites.js'), encoding='utf-8').read(), 'HUB_SPRITE_MAP')

    names = set()
    pvp = read_literal(open(os.path.join(ROOT, 'data', 'pvp-tier.js'), encoding='utf-8').read(), 'HUB_PVP_TIER')
    for rows in pvp.values():
        for r in rows:
            names.add(r['n'])
    top = read_literal(open(os.path.join(ROOT, 'data', 'raid-counters.js'), encoding='utf-8').read(), 'HUB_RAID_TOP')
    for rows in top.values():
        for r in rows:
            names.add(r['n'])
    counter_src = open(os.path.join(ROOT, 'data', 'raids.js'), encoding='utf-8').read()
    for rows in (read_literal(counter_src, 'COUNTERS') or {}).values():
        for r in rows:
            # C('이름', '영문', 등급, …) 형태의 호출 리터럴 — 첫 인자가 한글 이름
            if isinstance(r, dict) and r.get('__call__') == 'C' and r.get('args'):
                names.add(r['args'][0])

    def strip(name):
        s = re.sub(r'^(그림자|거다이맥스|다이맥스|메가|원시)\s*', '', name)
        s = re.sub(r'\s*[XY]$', '', s)
        s = re.sub(r'\s*[\(（][^\)）]*[\)）]\s*$', '', s)
        return s.strip()

    added = []
    for n in sorted(names):
        if n in sprite:
            continue
        pid = by_name.get(n) or by_name.get(strip(n))
        if pid:
            sprite[n] = pid
            added.append(n)

    print('이름 %d개 · 새로 채움 %d개 · 표 %d개' % (len(names), len(added), len(sprite)))
    if added:
        print('  +', ', '.join(added[:12]) + (' …' if len(added) > 12 else ''))
    if args.check:
        return 0

    lines = ['/* 오박사의 포켓몬 백과사전 — 이름 → 도감번호 (스프라이트 아이콘용)',
             '   배틀리그 티어(data/pvp-tier.js)·레이드 카운터(data/raid-counters.js)·레이드 추천(data/raids.js)의',
             '   한글 이름을 도감 번호로 이어 주는 표입니다. 메가·그림자·지역 폼은 기본 종의 도감 번호를 씁니다.',
             '   생성: tools/build_sprites.py (빠진 이름만 채웁니다). 도감 데이터가 바뀌면 다시 돌려 주세요.',
             '   지역 폼은 PokeAPI 폼 번호를 씁니다 — 알로라 나인테일 10104 · 가라르 코산호 10173 · 가라르 파이어 10171 · 히스이 붐볼 10232. */',
             'window.HUB_SPRITE_MAP = {']
    body = [',\n'.join('  %s: %d' % (json.dumps(k, ensure_ascii=False), v)
                       for k, v in sorted(sprite.items()))]
    lines.append(body[0])
    lines.append('};')
    with open(os.path.join(ROOT, 'data', 'sprites.js'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print('· 씀 data/sprites.js')
    return 0


if __name__ == '__main__':
    sys.exit(main())
